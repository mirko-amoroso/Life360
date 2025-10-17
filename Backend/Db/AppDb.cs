using Microsoft.EntityFrameworkCore;

public class AppDb(DbContextOptions<AppDb> o) : DbContext(o)
{
    public DbSet<Note> Notes => Set<Note>();
    public DbSet<Share> Shares => Set<Share>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        var note = modelBuilder.Entity<Note>();
        note.HasKey(n => n.Id);
        note.HasIndex(n => n.OwnerId);
        note.HasIndex(n => n.UpdatedAt);
        note.HasIndex(n => n.LockExpiresAt);
        note.HasIndex(n => n.LockOwnerId);
        note.Property(n => n.RowVersion).IsRowVersion();
        note.HasMany(n => n.Shares)
            .WithOne()
            .HasForeignKey(s => s.NoteId)
            .OnDelete(DeleteBehavior.Cascade);
        note.HasQueryFilter(n => n.DeletedAt == null);

        var share = modelBuilder.Entity<Share>();
        share.HasKey(s => s.Id);
        share.HasIndex(s => new { s.NoteId, s.UserId }).IsUnique();
    }
}
