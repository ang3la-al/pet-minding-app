"use client";

import { Box, Button, Container, Divider, Title } from "@mantine/core";
import Layout from "../../../components/Layout";
import { useAuth } from "../../../utils/useAuth";
import Reviews from "../../../components/Reviews";
import Link from "next/link";

export default function MyReviewsPage() {
  const { user, profile, loading } = useAuth();

  if (loading || !user || !profile) {
    return <Layout>Loading...</Layout>;
  }

  return (
    <Layout>
      <Container size="sm" mt="xl">
        <Title order={2}>My Reviews</Title>
        {profile.user_type === "owner" ? (
          <Reviews userId={user.id} showDelete showEdit role="owner" />
        ) : (
          <Reviews userId={user.id} role="minder" />
        )}

        <Divider my="md"/>

        <Box mt="md">
          <Link href="/owner" passHref>
            <Button>Back to dashboard</Button>
          </Link>
        </Box>
      </Container>
    </Layout>
  );
}