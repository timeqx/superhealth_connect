import { beforeEach, expect, it, vi } from "vitest";
import { GET } from "./route";

const mocks = vi.hoisted(() => ({ actor: vi.fn() }));
vi.mock("@/server/session", () => ({ getActor: mocks.actor }));
vi.mock("@/shared/supabase/config", () => ({ supabaseConfig: () => ({}) }));

const id = "70000000-0000-4000-8000-000000000001";
const path = `patient/${id}`;
const read = () => GET(new Request("http://localhost/"), { params: Promise.resolve({ id }) });
const query = {
  select: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
  is: vi.fn().mockReturnThis(),
  maybeSingle: vi.fn(),
};
const download = vi.fn();
const client = { from: () => query, storage: { from: () => ({ download }) } };

beforeEach(() => {
  vi.clearAllMocks();
  mocks.actor.mockResolvedValue({ role: "admin", client });
});

it.each(["image/jpeg", "image/png", "application/pdf"])("serves %s inline from private storage", async (mime) => {
  query.maybeSingle.mockResolvedValue({ data: { storage_path: path, mime_type: mime } });
  const bytes = new Uint8Array([1, 2, 3]);
  download.mockResolvedValue({ data: new Blob([bytes]) });
  const response = await read();
  expect(query.eq).toHaveBeenCalledWith("id", id);
  expect(query.is).toHaveBeenCalledWith("deleted_at", null);
  expect(download).toHaveBeenCalledWith(path);
  expect(response.status).toBe(200);
  expect(response.headers.get("Content-Type")).toBe(mime);
  expect(response.headers.get("Content-Disposition")).toBe("inline");
  expect(response.headers.get("Cache-Control")).toContain("no-store");
  expect(new Uint8Array(await response.arrayBuffer())).toEqual(bytes);
});

it.each([null, { role: "staff", client }, { role: "patient", client }])("requires an administrator before reading the document", async (actor) => {
  mocks.actor.mockResolvedValue(actor);
  expect((await read()).status).toBe(403);
  expect(query.select).not.toHaveBeenCalled();
});

it("rejects unsupported inline content before fetching the file", async () => {
  query.maybeSingle.mockResolvedValue({ data: { storage_path: path, mime_type: "text/html" } });
  expect((await read()).status).toBe(415);
  expect(download).not.toHaveBeenCalled();
});
