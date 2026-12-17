import { Drawer } from "@base-ui/react/drawer";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { useState } from "react";

function FolderPicker() {
  const [folderId, setFolderId] = useState("none");

  return (
    <Drawer.Root open>
      <Drawer.Portal>
        <Drawer.Viewport>
          <Drawer.Popup>
            <Drawer.Content>
              <select
                aria-label="Folder"
                value={folderId}
                onChange={(event) => setFolderId(event.target.value)}
              >
                <option value="none">Unfiled</option>
                <option value="folder-1">ACCESS POINT</option>
              </select>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

describe("Credential folder selector", () => {
  it("allows choosing a folder from inside the credential drawer", async () => {
    const user = userEvent.setup();
    render(<FolderPicker />);

    await user.selectOptions(
      await screen.findByRole("combobox", { name: "Folder" }),
      "folder-1"
    );

    expect(screen.getByRole("combobox", { name: "Folder" })).toHaveTextContent(
      "ACCESS POINT"
    );
  });
});
