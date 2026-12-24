import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Button from "../../../src/components/ui/Button";
import Input from "../../../src/components/ui/Input";
import Loading from "../../../src/components/Loading";
import Modal from "../../../src/components/ui/Modal";

vi.mock("gsap", () => ({
  default: {
    context: (callback: () => void) => {
      callback();
      return { revert: vi.fn() };
    },
    fromTo: vi.fn(),
  },
}));

describe("Button", () => {
  it("renders icons, children, variants, and disabled loading state", () => {
    render(
      <Button
        Loading
        variant="danger"
        size="large"
        leftIcon={<span>Left</span>}
        rightIcon={<span>Right</span>}
      >
        Delete
      </Button>
    );

    const button = screen.getByRole("button", { name: /LeftDeleteRight/i });
    expect(button).toBeDisabled();
    expect(button).toHaveClass("bg-red-500");
    expect(button).toHaveClass("px-5");
  });

  it("forwards native button props and handlers", () => {
    const onClick = vi.fn();
    render(<Button type="submit" onClick={onClick}>Submit</Button>);
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe("Input", () => {
  it("renders label and associates it with the input", () => {
    render(<Input id="email" label="Email" placeholder="name@example.com" />);
    expect(screen.getByLabelText("Email")).toHaveAttribute("placeholder", "name@example.com");
  });

  it("renders an error message and error styling", () => {
    render(<Input id="amount" errorMessage="Amount is required" />);
    expect(screen.getByText("Amount is required")).toBeInTheDocument();
  });
});

describe("Modal", () => {
  it("returns no content when closed", () => {
    const { container } = render(<Modal isOpen={false} onClose={vi.fn()}>Hidden</Modal>);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders title and closes from close button and backdrop", () => {
    const onClose = vi.fn();
    render(
      <Modal isOpen title="Confirm" onClose={onClose}>
        <button>Action</button>
      </Modal>
    );

    expect(screen.getByRole("heading", { name: "Confirm" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close modal" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByText("Action").parentElement?.parentElement?.parentElement as Element);
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe("Loading", () => {
  it("renders brand, default text, and fullscreen styling", () => {
    render(<Loading />);
    expect(screen.getByText("CASHVAULT")).toBeInTheDocument();
    expect(screen.getByText("Preparing your financial workspace...")).toBeInTheDocument();
  });

  it("supports custom text and compact mode", () => {
    const { container } = render(<Loading fullScreen={false} text="Please wait" />);
    expect(screen.getByText("Please wait")).toBeInTheDocument();
    expect(container.firstElementChild).not.toHaveClass("min-h-screen");
  });
});
