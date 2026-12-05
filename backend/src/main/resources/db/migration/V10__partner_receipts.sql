CREATE TABLE partner_cases (
    id uuid PRIMARY KEY,
    request_hash char(64) UNIQUE NOT NULL,
    status text NOT NULL CHECK (status IN ('PENDING','HOLD','VERIFIED','REGISTERED','REJECTED','WITHDRAWN')),
    created_at timestamptz NOT NULL,
    verified_at timestamptz,
    withdrawn_at timestamptz,
    venue_id bigint UNIQUE REFERENCES venues(id),
    copy_hash char(64),
    copy_until timestamptz NOT NULL,
    keep_reason text,
    keep_until timestamptz,
    CHECK ((keep_reason IS NULL) = (keep_until IS NULL))
);
CREATE TABLE partner_originals (
    case_id uuid PRIMARY KEY REFERENCES partner_cases ON DELETE CASCADE,
    snapshot text NOT NULL,
    digest char(64) NOT NULL
);
CREATE FUNCTION partner_no_overwrite() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION 'Submitted consent evidence cannot be overwritten';
END $$;
CREATE TRIGGER partner_original_is_immutable BEFORE UPDATE ON partner_originals
    FOR EACH ROW EXECUTE FUNCTION partner_no_overwrite();
CREATE TABLE partner_history (
    seq bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    case_id uuid NOT NULL REFERENCES partner_cases ON DELETE CASCADE,
    happened_at timestamptz NOT NULL DEFAULT now(),
    actor bigint,
    action text NOT NULL,
    details text NOT NULL
);
CREATE INDEX partner_history_case ON partner_history(case_id,seq);
CREATE INDEX partner_queue ON partner_cases(status,created_at);
-- Private document data has no public URL. All formats commit together.
CREATE TABLE partner_files (
    case_id uuid REFERENCES partner_cases ON DELETE CASCADE,
    format text NOT NULL,
    content_type text NOT NULL,
    filename text NOT NULL,
    digest char(64) NOT NULL,
    bytes bytea NOT NULL,
    PRIMARY KEY(case_id,format)
);
CREATE TRIGGER partner_file_is_immutable BEFORE UPDATE ON partner_files
    FOR EACH ROW EXECUTE FUNCTION partner_no_overwrite();
-- Only anonymous aggregate counts survive erasure.
CREATE TABLE partner_closed_counts (status text PRIMARY KEY, total bigint NOT NULL);

-- A crash between an S3 operation and commit is safe to replay. No signer data in the queue.
CREATE TABLE partner_archive_queue (
    case_id uuid NOT NULL, format text NOT NULL, op text NOT NULL,
    queued_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(case_id,format)
);
CREATE FUNCTION partner_queue_archive() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE target_id uuid; kind text; operation text;
BEGIN
    IF TG_OP = 'DELETE' THEN
        target_id := OLD.case_id; kind := OLD.format; operation := 'DELETE';
    ELSE
        target_id := NEW.case_id; kind := NEW.format; operation := 'PUT';
    END IF;
    INSERT INTO partner_archive_queue(case_id,format,op) VALUES(target_id,kind,operation)
    ON CONFLICT(case_id,format) DO UPDATE SET op=EXCLUDED.op,queued_at=now();
    RETURN NULL;
END $$;
CREATE TRIGGER partner_archive_changes AFTER INSERT OR DELETE ON partner_files
    FOR EACH ROW EXECUTE FUNCTION partner_queue_archive();
