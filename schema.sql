BEGIN;

-- Estensioni per UUID/random
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Funzione per aggiornare la RowVersion
CREATE OR REPLACE FUNCTION public.set_row_version() RETURNS trigger AS $$
BEGIN
NEW."RowVersion" := gen_random_bytes(8);
RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Tabella Notes
CREATE TABLE IF NOT EXISTS public."Notes" (
"Id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
"OwnerId" text NOT NULL,
"Title" text NULL,
"Body" text NULL,
"CreatedAt" timestamptz NOT NULL,
"UpdatedAt" timestamptz NOT NULL,
"DeletedAt" timestamptz NULL,
"LastModifiedBy" text NULL,
"RowVersion" bytea NOT NULL,
"LockOwnerId" text NULL,
"LockToken" text NULL,
"LockAcquiredAt" timestamptz NULL,
"LockExpiresAt" timestamptz NULL
);

-- Trigger per RowVersion (emula SQL Server rowversion)
DROP TRIGGER IF EXISTS trg_notes_row_version ON public."Notes";
CREATE TRIGGER trg_notes_row_version
BEFORE INSERT OR UPDATE ON public."Notes"
FOR EACH ROW EXECUTE FUNCTION public.set_row_version();

-- Indici Notes
CREATE INDEX IF NOT EXISTS idx_notes_ownerid ON public."Notes" ("OwnerId");
CREATE INDEX IF NOT EXISTS idx_notes_updatedat ON public."Notes" ("UpdatedAt");
CREATE INDEX IF NOT EXISTS idx_notes_lockexpiresat ON public."Notes" ("LockExpiresAt");
CREATE INDEX IF NOT EXISTS idx_notes_lockownerid ON public."Notes" ("LockOwnerId");
-- Facoltativo, per tombstones/feed:
-- CREATE INDEX IF NOT EXISTS idx_notes_deletedat_notnull ON public."Notes" ("DeletedAt") WHERE "DeletedAt" IS NOT NULL;

-- Tabella Shares
CREATE TABLE IF NOT EXISTS public."Shares" (
"Id" serial PRIMARY KEY,
"NoteId" uuid NOT NULL REFERENCES public."Notes" ("Id") ON DELETE CASCADE,
"UserId" text NOT NULL,
"Role" smallint NOT NULL DEFAULT 0 -- 0=Viewer, 1=Editor
);

-- Vincoli/indici Shares
CREATE UNIQUE INDEX IF NOT EXISTS ux_shares_note_user ON public."Shares" ("NoteId", "UserId");
CREATE INDEX IF NOT EXISTS idx_shares_userid ON public."Shares" ("UserId");

COMMIT;