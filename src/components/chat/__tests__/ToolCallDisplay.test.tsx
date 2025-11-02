import { test, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { ToolCallDisplay } from "../ToolCallDisplay";

afterEach(() => {
  cleanup();
});

// str_replace_editor tool tests
test("ToolCallDisplay displays friendly message for create command", () => {
  render(
    <ToolCallDisplay
      toolName="str_replace_editor"
      args={{ command: "create", path: "/App.jsx", file_text: "content" }}
      state="result"
      result={{ success: true }}
    />
  );

  expect(screen.getByText("Creating App.jsx")).toBeDefined();
  const status = screen.getByRole("status");
  expect(status.getAttribute("aria-label")).toBe(
    "Completed: Creating App.jsx"
  );
});

test("ToolCallDisplay displays friendly message for str_replace command", () => {
  render(
    <ToolCallDisplay
      toolName="str_replace_editor"
      args={{
        command: "str_replace",
        path: "/components/Counter.jsx",
        old_str: "old",
        new_str: "new",
      }}
      state="result"
      result={{ success: true }}
    />
  );

  expect(screen.getByText("Editing Counter.jsx")).toBeDefined();
});

test("ToolCallDisplay displays friendly message for insert command", () => {
  render(
    <ToolCallDisplay
      toolName="str_replace_editor"
      args={{
        command: "insert",
        path: "/utils/helper.js",
        insert_line: 10,
        new_str: "code",
      }}
      state="result"
      result={{ success: true }}
    />
  );

  expect(screen.getByText("Updating helper.js")).toBeDefined();
});

test("ToolCallDisplay displays friendly message for view command", () => {
  render(
    <ToolCallDisplay
      toolName="str_replace_editor"
      args={{ command: "view", path: "/README.md" }}
      state="result"
      result={{ success: true }}
    />
  );

  expect(screen.getByText("Viewing README.md")).toBeDefined();
});

// file_manager tool tests
test("ToolCallDisplay displays friendly message for rename command", () => {
  render(
    <ToolCallDisplay
      toolName="file_manager"
      args={{
        command: "rename",
        path: "/old.jsx",
        new_path: "/new.jsx",
      }}
      state="result"
      result={{ success: true }}
    />
  );

  expect(screen.getByText("Moving old.jsx to new.jsx")).toBeDefined();
});

test("ToolCallDisplay displays friendly message for delete command", () => {
  render(
    <ToolCallDisplay
      toolName="file_manager"
      args={{ command: "delete", path: "/temp.jsx" }}
      state="result"
      result={{ success: true }}
    />
  );

  expect(screen.getByText("Deleting temp.jsx")).toBeDefined();
});

// loading states tests
test("ToolCallDisplay shows spinner when state is not result", () => {
  render(
    <ToolCallDisplay
      toolName="str_replace_editor"
      args={{ command: "create", path: "/App.jsx" }}
      state="loading"
    />
  );

  const status = screen.getByRole("status");
  expect(status.getAttribute("aria-label")).toBe(
    "In progress: Creating App.jsx"
  );
  expect(screen.getByText("Creating App.jsx")).toBeDefined();
});

test("ToolCallDisplay shows operation icon when state is result", () => {
  render(
    <ToolCallDisplay
      toolName="str_replace_editor"
      args={{ command: "create", path: "/App.jsx" }}
      state="result"
      result={{ success: true }}
    />
  );

  const status = screen.getByRole("status");
  expect(status.getAttribute("aria-label")).toBe(
    "Completed: Creating App.jsx"
  );
});

// edge cases tests
test("ToolCallDisplay handles missing path gracefully", () => {
  render(
    <ToolCallDisplay
      toolName="str_replace_editor"
      args={{ command: "create" }}
      state="result"
      result={{ success: true }}
    />
  );

  expect(screen.getByText("Creating file")).toBeDefined();
});

test("ToolCallDisplay handles empty path gracefully", () => {
  render(
    <ToolCallDisplay
      toolName="str_replace_editor"
      args={{ command: "create", path: "" }}
      state="result"
      result={{ success: true }}
    />
  );

  expect(screen.getByText("Creating file")).toBeDefined();
});

test("ToolCallDisplay handles unknown command gracefully", () => {
  render(
    <ToolCallDisplay
      toolName="str_replace_editor"
      args={{ command: "unknown", path: "/test.jsx" }}
      state="result"
      result={{ success: true }}
    />
  );

  expect(screen.getByText("Working on test.jsx")).toBeDefined();
});

test("ToolCallDisplay handles unknown tool gracefully", () => {
  render(
    <ToolCallDisplay
      toolName="unknown_tool"
      args={{ path: "/test.jsx" }}
      state="result"
      result={{ success: true }}
    />
  );

  expect(screen.getByText("Processing...")).toBeDefined();
});

test("ToolCallDisplay handles nested paths correctly", () => {
  render(
    <ToolCallDisplay
      toolName="str_replace_editor"
      args={{
        command: "create",
        path: "/components/ui/button/Button.tsx",
      }}
      state="result"
      result={{ success: true }}
    />
  );

  expect(screen.getByText("Creating Button.tsx")).toBeDefined();
});

test("ToolCallDisplay handles paths with trailing slash", () => {
  render(
    <ToolCallDisplay
      toolName="str_replace_editor"
      args={{ command: "create", path: "/App.jsx/" }}
      state="result"
      result={{ success: true }}
    />
  );

  expect(screen.getByText("Creating App.jsx")).toBeDefined();
});

// accessibility tests
test("ToolCallDisplay has proper role attribute", () => {
  render(
    <ToolCallDisplay
      toolName="str_replace_editor"
      args={{ command: "create", path: "/App.jsx" }}
      state="result"
      result={{ success: true }}
    />
  );

  expect(screen.getByRole("status")).toBeDefined();
});

test("ToolCallDisplay has descriptive aria-label for completed state", () => {
  render(
    <ToolCallDisplay
      toolName="file_manager"
      args={{ command: "delete", path: "/temp.jsx" }}
      state="result"
      result={{ success: true }}
    />
  );

  const status = screen.getByRole("status");
  expect(status.getAttribute("aria-label")).toBe(
    "Completed: Deleting temp.jsx"
  );
});

test("ToolCallDisplay has descriptive aria-label for loading state", () => {
  render(
    <ToolCallDisplay
      toolName="file_manager"
      args={{ command: "delete", path: "/temp.jsx" }}
      state="loading"
    />
  );

  const status = screen.getByRole("status");
  expect(status.getAttribute("aria-label")).toBe(
    "In progress: Deleting temp.jsx"
  );
});

// visual styling tests
test("ToolCallDisplay applies correct color class for create operation", () => {
  const { container } = render(
    <ToolCallDisplay
      toolName="str_replace_editor"
      args={{ command: "create", path: "/App.jsx" }}
      state="result"
      result={{ success: true }}
    />
  );

  const element = container.querySelector('[role="status"]');
  expect(element?.className).toContain("text-blue-600");
  expect(element?.className).toContain("bg-blue-50");
  expect(element?.className).toContain("border-blue-200");
});

test("ToolCallDisplay applies correct color class for edit operation", () => {
  const { container } = render(
    <ToolCallDisplay
      toolName="str_replace_editor"
      args={{ command: "str_replace", path: "/App.jsx" }}
      state="result"
      result={{ success: true }}
    />
  );

  const element = container.querySelector('[role="status"]');
  expect(element?.className).toContain("text-amber-600");
  expect(element?.className).toContain("bg-amber-50");
  expect(element?.className).toContain("border-amber-200");
});

test("ToolCallDisplay applies correct color class for delete operation", () => {
  const { container } = render(
    <ToolCallDisplay
      toolName="file_manager"
      args={{ command: "delete", path: "/temp.jsx" }}
      state="result"
      result={{ success: true }}
    />
  );

  const element = container.querySelector('[role="status"]');
  expect(element?.className).toContain("text-red-600");
  expect(element?.className).toContain("bg-red-50");
  expect(element?.className).toContain("border-red-200");
});

test("ToolCallDisplay applies correct color class for rename operation", () => {
  const { container } = render(
    <ToolCallDisplay
      toolName="file_manager"
      args={{ command: "rename", path: "/old.jsx", new_path: "/new.jsx" }}
      state="result"
      result={{ success: true }}
    />
  );

  const element = container.querySelector('[role="status"]');
  expect(element?.className).toContain("text-purple-600");
  expect(element?.className).toContain("bg-purple-50");
  expect(element?.className).toContain("border-purple-200");
});
