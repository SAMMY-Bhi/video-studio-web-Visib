import { describe, expect, it } from "vitest";
import { deleteProject, getProject, saveProject } from "../src/lib/projectStore";

describe("projectStore", () => {
  it("creates, reads, and deletes a validated project", async () => {
    const project = await saveProject({
      name: "Store test",
      script: "A small test scene.",
      wpm: 150,
      orientation: "16:9",
      segments: [{
        id: "scene-store-test",
        text: "A small test scene.",
        visualQuery: "quiet landscape",
        backupQueries: ["quiet landscape", "wide nature scene"],
        durationSec: 5,
      }],
    });

    expect(project.id).toMatch(/^[0-9a-f-]{36}$/i);
    await expect(getProject(project.id)).resolves.toMatchObject({
      id: project.id,
      name: "Store test",
      orientation: "16:9",
    });
    expect(await deleteProject(project.id)).toBe(true);
    await expect(getProject(project.id)).resolves.toBeNull();
  });

  it("rejects malformed project IDs and ignores invalid lookup IDs", async () => {
    await expect(saveProject({
      id: "../../outside",
      name: "Unsafe ID",
      script: "",
      wpm: 150,
      orientation: "16:9",
      segments: [],
    })).rejects.toThrow("Invalid project data");
    await expect(getProject("../../outside")).resolves.toBeNull();
    expect(await deleteProject("../../outside")).toBe(false);
  });

  it("rejects invalid project settings", async () => {
    await expect(saveProject({
      name: "Invalid",
      script: "",
      wpm: 10,
      orientation: "wide",
      segments: [],
    })).rejects.toThrow("Invalid project data");
  });
});
