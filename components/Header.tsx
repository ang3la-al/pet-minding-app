"use client";

import { Anchor, Group, Text } from "@mantine/core";
import Link from "next/link";
import AuthModal from "./AuthModal";
import UserButton from "./UserButton";

interface HeaderProps {
  user: { id: string; name?: string; avatar_url?: string | null; role?: string } | null;
  loading: boolean;
  title?: string;
  titleLink?: string;
  showAuthModal?: boolean;
}

export default function Header({
  user,
  loading,
  title = "TailSync",
  titleLink = "/",
  showAuthModal = true,
}: HeaderProps) {
  return (
    <Group justify="space-between" align="center" h="100%" px="md">
      <Anchor href={titleLink} >
        <Text
          size="xl"
          fw={1000}
          variant="gradient"
          gradient={{ from: "#dc0c61", to: "#fb6f19", deg: 30 }}
          style={{ cursor: "pointer" }}
        >
          {title}
        </Text>
      </Anchor>

      {!loading && (user ? (
  <UserButton 
    user={{ 
      id: user.id, 
      name: user.name || "User",
      avatar_url: user.avatar_url,
      role: user.role
    }} 
  />
) : showAuthModal && <AuthModal />)}
    </Group>
  );
}