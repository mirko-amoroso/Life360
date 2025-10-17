public enum ShareRole
{
    Viewer = 0,
    Editor = 1,
}

public class Share {
    public int Id { get; set; }
    public required Guid NoteId { get; set; }
    public required string UserId { get; set; }
    public ShareRole Role { get; set; } = ShareRole.Viewer;
}
