using System;

public record NoteCreateDto(string? Title, string? Body);

public record NoteUpdateDto(string? Title, string? Body, string RowVersionBase64);

public record NoteDto(
    Guid Id,
    string OwnerId,
    string? Title,
    string? Body,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt,
    byte[] RowVersion,
    string? LockOwnerId,
    DateTimeOffset? LockExpiresAt
);

public record NoteChangeFeed(
    NoteDto[] Items,
    Guid[] Tombstones,
    DateTimeOffset NextSince
);

public record NoteLockResponse(
    Guid NoteId,
    string OwnerId,
    string Token,
    DateTimeOffset ExpiresAt
);
