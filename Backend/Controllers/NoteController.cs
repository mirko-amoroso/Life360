using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;

[ApiController, Route("api/notes")]
public class NoteController(AppDb db, IHubContext<LiveHub> hub) : ControllerBase
{
    // Estrae l'utente corrente da header semplice (placeholder per auth reale)
    string? TryGetUserId() =>
        Request.Headers.TryGetValue("X-User-Id", out var v) && !string.IsNullOrWhiteSpace(v) ? v.ToString() : null;

    static NoteDto ToDto(Note n) => new(
        n.Id,
        n.OwnerId,
        n.Title,
        n.Body,
        n.CreatedAt,
        n.UpdatedAt,
        n.RowVersion,
        n.LockOwnerId,
        n.LockExpiresAt
    );

    const int LockTtlSeconds = 180; // 3 minuti
    static bool IsLockedByOther(Note n, string userId, DateTimeOffset now)
        => n.LockOwnerId != null && n.LockExpiresAt != null && n.LockExpiresAt > now && n.LockOwnerId != userId;

    async Task NotifyAsync(Note note, string type)
    {
        var recipients = new HashSet<string> { note.OwnerId };
        foreach (var s in note.Shares)
            recipients.Add(s.UserId);

        var payload = new { id = note.Id, type, updatedAt = note.UpdatedAt };
        foreach (var userId in recipients)
        {
            await hub.Clients.Group($"user:{userId}").SendAsync("noteChanged", payload);
        }
    }

    // Lista note accessibili (owner o condivise)
    [HttpGet]
    public async Task<ActionResult<IEnumerable<NoteDto>>> Get()
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized("Missing X-User-Id header");

        var q = db.Notes
            .AsNoTracking()
            .Where(n => n.OwnerId == userId || n.Shares.Any(s => s.UserId == userId));

        var list = await q.OrderByDescending(n => n.UpdatedAt).Select(n => ToDto(n)).ToListAsync();
        return Ok(list);
    }

    // Feed di cambiamenti semplice basato su UpdatedAt (tombstones via DeletedAt)
    [HttpGet("changes")]
    public async Task<ActionResult<NoteChangeFeed>> Changes([FromQuery] DateTimeOffset? since)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized("Missing X-User-Id header");
        var sinceValue = since ?? DateTimeOffset.MinValue;

        var accessible = db.Notes
            .AsNoTracking()
            .IgnoreQueryFilters() // includiamo anche le cancellate per tombstones
            .Where(n => n.OwnerId == userId || n.Shares.Any(s => s.UserId == userId));

        var items = await accessible
            .Where(n => n.DeletedAt == null && n.UpdatedAt > sinceValue)
            .OrderBy(n => n.UpdatedAt)
            .Select(n => ToDto(n))
            .ToArrayAsync();

        var tombstones = await accessible
            .Where(n => n.DeletedAt != null && n.DeletedAt > sinceValue)
            .OrderBy(n => n.DeletedAt)
            .Select(n => n.Id)
            .ToArrayAsync();

        var nextSince = items.Length > 0
            ? items[^1].UpdatedAt
            : (sinceValue > DateTimeOffset.MinValue ? sinceValue : DateTimeOffset.UtcNow);

        return Ok(new NoteChangeFeed(items, tombstones, nextSince));
    }

    // Crea nuova nota (l'owner è l'utente corrente)
    [HttpPost]
    public async Task<ActionResult<NoteDto>> Create(NoteCreateDto dto)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized("Missing X-User-Id header");

        var now = DateTimeOffset.UtcNow;
        var note = new Note
        {
            Id = Guid.NewGuid(),
            OwnerId = userId,
            Title = dto.Title,
            Body = dto.Body,
            CreatedAt = now,
            UpdatedAt = now,
            LastModifiedBy = userId,
        };

        db.Notes.Add(note);
        await db.SaveChangesAsync();

        // ricarico Shares per notifica uniforme
        await db.Entry(note).Collection(n => n.Shares).LoadAsync();
        await NotifyAsync(note, "created");

        return CreatedAtAction(nameof(GetById), new { id = note.Id }, ToDto(note));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<NoteDto>> GetById(Guid id)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized("Missing X-User-Id header");

        var note = await db.Notes.AsNoTracking()
            .Where(n => n.Id == id && (n.OwnerId == userId || n.Shares.Any(s => s.UserId == userId)))
            .FirstOrDefaultAsync();
        if (note is null) return NotFound();
        return Ok(ToDto(note));
    }

    // Aggiorna con concorrenza ottimistica basata su RowVersion (base64)
    [HttpPut("{id}")]
    public async Task<ActionResult<NoteDto>> Update(Guid id, NoteUpdateDto dto)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized("Missing X-User-Id header");

        var note = await db.Notes
            .Include(n => n.Shares)
            .FirstOrDefaultAsync(n => n.Id == id && (n.OwnerId == userId || n.Shares.Any(s => s.UserId == userId)));
        if (note is null) return NotFound();

        // Se non owner, serve ruolo editor per modificare
        var canEdit = note.OwnerId == userId || note.Shares.Any(s => s.UserId == userId && s.Role == ShareRole.Editor);
        if (!canEdit) return Forbid();

        // Enforce soft lock: se bloccata da altri e lock non scaduto, 423 Locked
        var now = DateTimeOffset.UtcNow;
        if (IsLockedByOther(note, userId, now))
        {
            return StatusCode(423, new { message = "Locked by another user", lockedBy = note.LockOwnerId, expiresAt = note.LockExpiresAt });
        }

        byte[] clientRowVersion;
        try { clientRowVersion = Convert.FromBase64String(dto.RowVersionBase64); }
        catch { return BadRequest("Invalid RowVersionBase64"); }

        // Imposta il valore originale per la concorrenza
        db.Entry(note).Property(n => n.RowVersion).OriginalValue = clientRowVersion;

        note.Title = dto.Title;
        note.Body = dto.Body;
        note.UpdatedAt = DateTimeOffset.UtcNow;
        note.LastModifiedBy = userId;

        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            // Conflitto: ricarica i valori correnti e ritorna 409 con la risorsa attuale
            await db.Entry(note).ReloadAsync();
            return Conflict(new { message = "Concurrency conflict", current = ToDto(note) });
        }

        await NotifyAsync(note, "updated");
        return Ok(ToDto(note));
    }

    // Acquire o renew lock (lease)
    [HttpPost("{id}/lock")]
    public async Task<ActionResult<NoteLockResponse>> AcquireLock(Guid id)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized("Missing X-User-Id header");

        var note = await db.Notes.Include(n => n.Shares)
            .FirstOrDefaultAsync(n => n.Id == id && (n.OwnerId == userId || n.Shares.Any(s => s.UserId == userId)));
        if (note is null) return NotFound();

        // Serve almeno viewer per leggere; per edit serve editor/owner, ma il lock lo concediamo a chi può editare
        var canEdit = note.OwnerId == userId || note.Shares.Any(s => s.UserId == userId && s.Role == ShareRole.Editor);
        if (!canEdit) return Forbid();

        var now = DateTimeOffset.UtcNow;
        if (IsLockedByOther(note, userId, now))
        {
            return StatusCode(423, new { message = "Locked by another user", lockedBy = note.LockOwnerId, expiresAt = note.LockExpiresAt });
        }

        // Se libero o tuo o scaduto → acquisisci/rinnova
        note.LockOwnerId = userId;
        note.LockToken = Guid.NewGuid().ToString();
        note.LockAcquiredAt = now;
        note.LockExpiresAt = now.AddSeconds(LockTtlSeconds);
        note.UpdatedAt = now; // opzionale: segnare attività
        note.LastModifiedBy = userId;

        try
        {
            await db.SaveChangesAsync();
        }
        catch (DbUpdateConcurrencyException)
        {
            // Riprova una volta ricaricando
            await db.Entry(note).ReloadAsync();
            if (IsLockedByOther(note, userId, DateTimeOffset.UtcNow))
                return StatusCode(423, new { message = "Locked by another user", lockedBy = note.LockOwnerId, expiresAt = note.LockExpiresAt });
            // ritenta acquisizione semplice
            note.LockOwnerId = userId;
            note.LockToken = Guid.NewGuid().ToString();
            note.LockAcquiredAt = DateTimeOffset.UtcNow;
            note.LockExpiresAt = note.LockAcquiredAt.Value.AddSeconds(LockTtlSeconds);
            await db.SaveChangesAsync();
        }

        await NotifyAsync(note, "lock");
        return Ok(new NoteLockResponse(note.Id, userId, note.LockToken!, note.LockExpiresAt!.Value));
    }

    // Rilascia lock (richiede token)
    [HttpPost("{id}/unlock")]
    public async Task<IActionResult> ReleaseLock(Guid id, [FromHeader(Name = "X-Lock-Token")] string? token)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized("Missing X-User-Id header");
        if (string.IsNullOrWhiteSpace(token)) return BadRequest("Missing X-Lock-Token header");

        var note = await db.Notes.Include(n => n.Shares)
            .FirstOrDefaultAsync(n => n.Id == id && (n.OwnerId == userId || n.Shares.Any(s => s.UserId == userId)));
        if (note is null) return NotFound();

        var now = DateTimeOffset.UtcNow;
        var isActiveLock = note.LockOwnerId != null && note.LockExpiresAt != null && note.LockExpiresAt > now;
        if (!isActiveLock) return NoContent();
        if (note.LockOwnerId != userId || note.LockToken != token)
            return StatusCode(423, new { message = "Lock owned by another or invalid token" });

        note.LockOwnerId = null;
        note.LockToken = null;
        note.LockAcquiredAt = null;
        note.LockExpiresAt = null;
        note.UpdatedAt = now;
        note.LastModifiedBy = userId;
        await db.SaveChangesAsync();

        await NotifyAsync(note, "unlock");
        return NoContent();
    }

    // Soft delete
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var userId = TryGetUserId();
        if (userId is null) return Unauthorized("Missing X-User-Id header");

        var note = await db.Notes.Include(n => n.Shares)
            .FirstOrDefaultAsync(n => n.Id == id && (n.OwnerId == userId || n.Shares.Any(s => s.UserId == userId)));
        if (note is null) return NotFound();

        if (note.OwnerId != userId) return Forbid(); // solo owner può cancellare

        note.DeletedAt = DateTimeOffset.UtcNow;
        note.UpdatedAt = note.DeletedAt.Value;
        note.LastModifiedBy = userId;
        await db.SaveChangesAsync();

        await NotifyAsync(note, "deleted");
        return NoContent();
    }
}
