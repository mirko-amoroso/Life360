using System;
using System.ComponentModel.DataAnnotations;

public class Note {
    public Guid Id { get; set; }
    public required string OwnerId { get; set; }
    public string? Title { get; set; }
    public string? Body { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }
    public DateTimeOffset? DeletedAt { get; set; }
    public string? LastModifiedBy { get; set; }

    [Timestamp]
    public byte[] RowVersion { get; set; } = Array.Empty<byte>();

    // Soft lock (lease) per modifica concorrente
    public string? LockOwnerId { get; set; }
    public string? LockToken { get; set; }
    public DateTimeOffset? LockAcquiredAt { get; set; }
    public DateTimeOffset? LockExpiresAt { get; set; }

    // sharing semplice
    public List<Share> Shares { get; set; } = [];
}
