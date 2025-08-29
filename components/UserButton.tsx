"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { IconChevronDown, IconLogout, IconSettings, IconDashboard } from "@tabler/icons-react";
import { Group, Menu, Text, UnstyledButton, Avatar } from "@mantine/core";
import { handleLogout } from "../utils/logout";
import { useAuth } from "../utils/useAuth";

interface UserButtonProps {
  user?: {
    id: string;
    name: string;
    avatar_url?: string | null;
    role?: string;
  };
}

export default function UserButton({ user }: UserButtonProps) {
  const router = useRouter();
  const [userMenuOpened, setUserMenuOpened] = useState(false);
  const { user: authUser, profile } = useAuth();
  
  const currentUser = {
    id: user?.id || authUser?.id || "",
    name: user?.name || authUser?.name || "My Account",
    avatar_url: user?.avatar_url || authUser?.avatar_url || null,
    role: (user?.role || profile?.user_type)?.toLowerCase()
  };

  const roleDashboardMap: Record<string, string> = {
    admin: "/admin",
    minder: "/minder",
    owner: "/owner"
  };

  const dashboardPath = currentUser.role ? roleDashboardMap[currentUser.role] : null;

  return (
    <Menu
      width={260}
      position="bottom-end"
      transitionProps={{ transition: "pop-top-right" }}
      opened={userMenuOpened}
      onClose={() => setUserMenuOpened(false)}
      onOpen={() => setUserMenuOpened(true)}
      withinPortal
    >
      <Menu.Target>
        <UnstyledButton>
          <Group gap={7}>
            <Avatar
              src={currentUser.avatar_url || undefined}
              alt={currentUser.name}
              size="sm"
              radius="xl"
            >
              {!currentUser.avatar_url && 
                currentUser.name.split(" ").map((n) => n[0]).join("")}
            </Avatar>
            <Text fw={500} size="sm" mr={3}>
              {currentUser.name}
            </Text>
            <IconChevronDown size={12} stroke={1.5} />
          </Group>
        </UnstyledButton>
      </Menu.Target>

      <Menu.Dropdown>
        {dashboardPath && (
          <Menu.Item
            leftSection={<IconDashboard size={16} stroke={1.5} />}
            onClick={() => router.push(dashboardPath)}
          >
            Dashboard
          </Menu.Item>
        )}
        
        <Menu.Item
          leftSection={<IconSettings size={16} stroke={1.5} />}
          onClick={() => router.push("/account")}
        >
          Account settings
        </Menu.Item>

        <Menu.Divider />

        <Menu.Item
          leftSection={<IconLogout size={16} stroke={1.5} />}
          onClick={() => handleLogout(router)}
          color="red"
        >
          Logout
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}