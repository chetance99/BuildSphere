import { describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "../../test/utils";
import { Modal } from "./Modal";

describe("Modal", () => {
  it("closes immediately via the close button when not dirty", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    renderWithProviders(
      <Modal open onOpenChange={onOpenChange} title="Edit site">
        <div>Body</div>
      </Modal>
    );

    await user.click(screen.getByRole("button", { name: "Close dialog" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("asks for confirmation before discarding dirty changes", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    renderWithProviders(
      <Modal open onOpenChange={onOpenChange} title="Edit site" dirty>
        <div>Body</div>
      </Modal>
    );

    await user.click(screen.getByRole("button", { name: "Close dialog" }));
    expect(onOpenChange).not.toHaveBeenCalled();

    const discardButton = await screen.findByRole("button", { name: "Discard" });
    await user.click(discardButton);
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it("keeps editing when the discard prompt is cancelled", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    renderWithProviders(
      <Modal open onOpenChange={onOpenChange} title="Edit site" dirty>
        <div>Body</div>
      </Modal>
    );

    await user.click(screen.getByRole("button", { name: "Close dialog" }));
    await user.click(
      await screen.findByRole("button", { name: "Keep editing", hidden: true })
    );
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("does not close when busy", () => {
    const onOpenChange = vi.fn();
    renderWithProviders(
      <Modal open onOpenChange={onOpenChange} title="Saving" busy>
        <div>Body</div>
      </Modal>
    );
    expect(screen.getByRole("button", { name: "Close dialog" })).toBeDisabled();
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
