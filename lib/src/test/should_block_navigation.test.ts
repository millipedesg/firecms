import { expect, it, describe } from "@jest/globals";
import { shouldBlockSidePanelNavigation } from "../core/internal/should_block_navigation";

const location = (key: string, panels?: string[], pathname = `/${key}`) => ({
    key,
    pathname,
    search: "",
    hash: "",
    state: panels ? { panels } : null
}) as any;

const list = location("list");
const project = location("project", ["project"]);
const record = location("record", ["project", "record"]);

const shouldBlock = (currentLocation: any, nextLocation: any, openPanelKeys: string[], historyAction = "POP") =>
    shouldBlockSidePanelNavigation({ currentLocation, nextLocation, historyAction, openPanelKeys });

describe("shouldBlockSidePanelNavigation", () => {

    it("blocks going back when it closes the top panel", () => {
        expect(shouldBlock(project, list, ["project"])).toBe(true);
        expect(shouldBlock(record, project, ["project", "record"])).toBe(true);
    });

    it("allows the navigation that follows closing a stacked panel", () => {
        expect(shouldBlock(record, project, ["project"])).toBe(false);
    });

    it("allows going back from an entry the router does not know about", () => {
        expect(shouldBlock(project, project, ["project"])).toBe(false);
        expect(shouldBlock(list, list, ["dialog_without_url"])).toBe(false);
    });

    it("blocks when the same entity is only open further down", () => {
        expect(shouldBlock(location("again", ["project", "record", "project"]), record,
            ["project", "record", "project"])).toBe(true);
    });

    it("only blocks history navigations", () => {
        expect(shouldBlock(project, list, ["project"], "PUSH")).toBe(false);
        expect(shouldBlock(project, list, ["project"], "REPLACE")).toBe(false);
    });

    it("does not block without open panels", () => {
        expect(shouldBlock(project, list, [])).toBe(false);
    });
});
