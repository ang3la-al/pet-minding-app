"use client";

import { Modal, Button } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { AuthenticationForm } from "./AuthenticationForm";

export default function AuthModal() {
  const [opened, { open, close }] = useDisclosure(false);

  return (
    <>
      <Button onClick={open}>
        Login or Register
      </Button>

      <Modal opened={opened} onClose={close} centered withCloseButton={false}>
        <AuthenticationForm />
      </Modal>
    </>
  );
}