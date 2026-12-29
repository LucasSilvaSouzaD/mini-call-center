-- Atendentes e seus ramais / Agents and their extensions
CREATE TABLE agents (
  id        integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name      text NOT NULL,
  extension text NOT NULL UNIQUE
);

-- Uma linha por chamada / One row per call
CREATE TABLE calls (
  id             uuid PRIMARY KEY,
  from_number    text NOT NULL,
  to_number      text NOT NULL,
  status         text NOT NULL CHECK (status IN ('queued', 'dialing', 'answered', 'failed')),
  attempts       integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  agent_id       integer REFERENCES agents (id),
  failure_reason text,
  created_at     timestamptz NOT NULL DEFAULT now()
);

-- O que aconteceu com cada chamada, e quando / What happened to each call, and when
CREATE TABLE call_history (
  id      bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  call_id uuid NOT NULL REFERENCES calls (id) ON DELETE CASCADE,
  type    text NOT NULL,
  at      timestamptz NOT NULL
);

INSERT INTO agents (name, extension) VALUES
  ('Ana', '1001'), ('Bruno', '1002'), ('Carla', '1003');
