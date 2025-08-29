"use client";

import { AppShell, Center, Container, Text } from "@mantine/core";
import { ReactNode } from "react";
import Header from "./Header";
import { useAuth } from "../utils/useAuth";

interface LayoutProps {
  children: ReactNode;
  header?: ReactNode;
  headerHeight?: number;
}

export default function Layout({ children, header, headerHeight = 60 }: LayoutProps) {
  const { user, loading, error } = useAuth();

  if (error) {
    return (
      <Container>
        <Text>{error}</Text>
      </Container>
    );
  }

  return (
    <AppShell header={{ height: headerHeight }}>
      <AppShell.Header>
        <Container h="100%" px="0">
          {header || <Header user={user} loading={loading} />}
        </Container>
      </AppShell.Header>

      <AppShell.Main>
        <Container>{children}</Container>
      </AppShell.Main>

      <AppShell.Footer>
        <Center>
          <Text size="xs">© {new Date().getFullYear()} TailSync</Text>
        </Center>
      </AppShell.Footer>
    </AppShell>
  );
}