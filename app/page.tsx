"use client";

import { Container, Divider, Grid, Stack, Text, Title } from "@mantine/core";
import Layout from "../components/Layout";
import "@mantine/dates/styles.css";
import { useAuth } from "../utils/useAuth"; // adjust path if needed

const BENEFITS_FOR_OWNERS = [
  "🐶 Find trusted pet minders to care for your pets",
  "📅 Easily schedule bookings",
  "📸 Get updates on pet wellbeing",
];

const BENEFITS_FOR_MINDERS = [
  "🐾 Connect with pet owners looking for reliable minders",
  "💼 Set up a flexible booking schedule",
  "💰 Earn money doing what you love",
];

const WHY_CHOOSE_TAILSYNC = [
  "✔ Find trusted and verified pet minders near you",
  "✔ Enjoy a secure and easy booking process",
  "✔ Get frequent, real-time updates on your pet",
];

export default function HomePage() {
  const { user, profile, loading } = useAuth();

  if (loading) return <Text>Loading...</Text>;

  if (profile?.is_suspended) {
    return (
      <Layout>
        <Container size="sm" py="xl">
          <Stack align="center">
            <Title order={2} ta="center" style={{ color: "red" }}>
              Account Suspended
            </Title>
            <Text ta="center">
              Your account has been suspended. Please contact support for assistance.
            </Text>
          </Stack>
        </Container>
      </Layout>
    );
  }

  return (
    <Layout>
      <Container py={{ base: "xl", md: "3rem" }} size="lg">
        <Stack gap="xl" align="center">
          {/* Hero Section */}
          <Stack gap="md" align="center">
            <Title order={1} ta="center" fw={700}>
              Welcome to TailSync!
            </Title>
            <Text size="lg" ta="center">
              Your go-to choice for pet minding services!
            </Text>
          </Stack>

          <Divider w="100%" my="sm" />

          {/* Benefits Grid */}
          <Grid gutter={{ base: "md", md: "xl" }}>
            <Grid.Col span={{ base: 12, md: 6 }}>
              <BenefitSection title="For Pet Owners" items={BENEFITS_FOR_OWNERS} />
            </Grid.Col>

            <Grid.Col span={{ base: 12, md: 6 }}>
              <BenefitSection title="For Pet Minders" items={BENEFITS_FOR_MINDERS} />
            </Grid.Col>
          </Grid>

          <Divider w="100%" my="sm" />

          {/* Why Choose Section */}
          <Stack gap="md" align="center" maw={800}>
            <Title order={2} ta="center">
              Why choose TailSync?
            </Title>
            <Stack gap="xs" align="center">
              {WHY_CHOOSE_TAILSYNC.map((item, index) => (
                <Text key={index}>{item}</Text>
              ))}
            </Stack>
          </Stack>
        </Stack>
      </Container>
    </Layout>
  );
}

type BenefitSectionProps = {
  title: string;
  items: string[];
};

function BenefitSection({ title, items }: BenefitSectionProps) {
  return (
    <Stack gap="md" align="center">
      <Title order={3} ta="center">
        {title}
      </Title>
      <Stack gap="xs">
        {items.map((item, index) => (
          <Text key={index}>{item}</Text>
        ))}
      </Stack>
    </Stack>
  );
}
