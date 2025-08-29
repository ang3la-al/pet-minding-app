"use client";

import { useEffect, useState } from "react";
import Layout from "../../components/Layout";
import {
  Text, Title, Container, Button, Card,
  Select, Stack, Group, Loader, Avatar, Badge, Box
} from "@mantine/core";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../../utils/supabaseClient";
import { IconMessageCircle, IconCalendar } from '@tabler/icons-react';
import {NewChatTrigger} from "../../components/ChatTrigger"

type Minder = {
  id: string;
  pet_types: string[] | null;
  pet_behaviors: string[] | null;
  profiles: {
    full_name: string;
    avatar_url?: string;
    city: string;
    postcode: string;
    user_type: string;
  } | null;
};

export default function SearchPage() {
  const [minders, setMinders] = useState<Minder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [petTypeFilter, setPetTypeFilter] = useState<string | null>(null);
  const [behaviourFilter, setBehaviourFilter] = useState<string | null>(null);

  const router = useRouter();

  useEffect(() => {
    const fetchMinders = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("minders")
          .select(`
            id, 
            pet_types, 
            pet_behaviors,
            profiles (
              full_name,
              avatar_url,
              city,
              postcode,
              user_type
            )
          `);

        if (error) throw error;

        const normalizedData = (data || []).map(minder => ({
          ...minder,
          profiles: Array.isArray(minder.profiles) ? minder.profiles[0] : minder.profiles
        }));

        setMinders(normalizedData);
      } catch (error) {
        console.error("Error fetching minders:", error);
        setError(error instanceof Error ? error.message : "Failed to fetch minders");
      } finally {
        setLoading(false);
      }
    };

    fetchMinders();
  }, []);

  const clearFilters = () => {
    setSearch("");
    setPetTypeFilter(null);
    setBehaviourFilter(null);
  };

  const isFilterActive = search || petTypeFilter || behaviourFilter;

  const filteredMinders = minders.filter((minder) => {
    const matchesSearch = search 
      ? (minder.profiles?.full_name?.toLowerCase().includes(search.toLowerCase()) || 
        minder.id.toLowerCase().includes(search.toLowerCase()))
      : true;
      
    const matchesPetType = petTypeFilter 
      ? (Array.isArray(minder.pet_types) && minder.pet_types.includes(petTypeFilter))
      : true;
      
    const matchesBehavior = behaviourFilter 
      ? (Array.isArray(minder.pet_behaviors) && minder.pet_behaviors.includes(behaviourFilter))
      : true;

    return matchesSearch && matchesPetType && matchesBehavior;
  });

  const goToBookingPage = (id: string) => {
    router.push(`/owner_datepicker?minder_id=${id}`);
  };

  const goToChatPage = async (minderId: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const chatExists = await NewChatTrigger(minderId, user.id);

    if (chatExists) {
      router.push("/chat"); // If chat exists, navigate
    } else {
      console.log("No chat yet, create a new one."); // Handle new chat creation here if needed
    }
  };

  const petTypeOptions = Array.from(
    new Set(minders.flatMap(m => m.pet_types || []))
  ).filter(Boolean) as string[];

  const behaviorOptions = Array.from(
    new Set(minders.flatMap(m => m.pet_behaviors || []))
  ).filter(Boolean) as string[];

  return (
    <Layout>
      <Container py={{ base: "xl", md: "3rem" }} size="lg">
        <Title order={1}>Find a Pet Minder</Title>
        <Text mb="md">Search and connect with experienced pet minders near you.</Text>

        <input
          type="text"
          placeholder="Search by name or ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            padding: "8px 12px",
            borderRadius: "4px",
            border: "1px solid #ced4da",
            width: "100%",
            marginBottom: "16px"
          }}
        />

        <Stack mt="md">
          <Select
            placeholder="Filter by pet type"
            data={petTypeOptions}
            value={petTypeFilter}
            onChange={setPetTypeFilter}
            clearable
          />

          <Select
            placeholder="Filter by pet behavior"
            data={behaviorOptions}
            value={behaviourFilter}
            onChange={setBehaviourFilter}
            clearable
          />
        </Stack>

        <Group mt="md">
          <Button onClick={clearFilters} disabled={!isFilterActive} color="gray">
            Clear Filters
          </Button>
        </Group>

        {loading ? (
          <Group justify="center" mt="xl">
            <Loader />
          </Group>
        ) : error ? (
          <Text mt="md" color="red">{error}</Text>
        ) : filteredMinders.length > 0 ? (
          <Stack mt="md" gap="sm">
            {filteredMinders.map((minder) => (
              <Card 
                key={minder.id} 
                shadow="sm" 
                padding="lg" 
                radius="md"
                //onClick={() => goToBookingPage(minder.id)} 
                //style={{ cursor: "pointer" }}
                withBorder
              >
                <Group>
                  <Avatar 
                    src={minder.profiles?.avatar_url} 
                    alt={minder.profiles?.full_name} 
                    radius="xl"
                  />
                  <div>
                    <Text fw={600} size="lg">
                      {minder.profiles?.full_name || 'Anonymous Minder'}
                    </Text>
                    <Group gap="xs">
                      <Text c="dimmed" size="sm">
                        {minder.profiles?.city}, {minder.profiles?.postcode}
                      </Text>
                      <Badge color="teal" variant="light">
                        {minder.profiles?.user_type}
                      </Badge>
                    </Group>
                  </div>
                </Group>

                <Group mt="md" gap="xl">
                  <div>
                    <Text size="sm" fw={500}>Works with:</Text>
                    <Text size="sm">
                      {Array.isArray(minder.pet_types) && minder.pet_types.length > 0 
                        ? minder.pet_types.join(", ") 
                        : "Not specified"}
                    </Text>
                  </div>
                  <div>
                    <Text size="sm" fw={500}>Preferred behaviors:</Text>
                    <Text size="sm">
                      {Array.isArray(minder.pet_behaviors) && minder.pet_behaviors.length > 0
                        ? minder.pet_behaviors.join(", ") 
                        : "Not specified"}
                    </Text>
                  </div>
                </Group>

                <Group
                  mt="md"
                  style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: '10px',
                  }}
                >
                  <Button
                    variant="light"
                    onClick={() => goToChatPage(minder.id)}
                    rightSection={<IconMessageCircle size={16} />}
                  >
                    Go to Chat
                  </Button>
                  <Button
                    variant="filled"
                    onClick={() => goToBookingPage(minder.id)}
                    rightSection={<IconCalendar size={16} />}
                  >
                    Book a Walk
                  </Button>
                </Group>
              </Card>
            ))}
          </Stack>
        ) : (
          <Text mt="md" size="sm" color="red">
            Sorry, no pet minders found. Please try adjusting your filters.
          </Text>
        )}

        <Link href="/owner">
          <Button mt="xl" variant="outline">
            Back to dashboard
          </Button>
        </Link>
      </Container>
    </Layout>
  );
}