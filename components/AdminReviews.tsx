"use client";

import { useEffect, useState } from "react";
import { supabase } from "../utils/supabaseClient";
import {
  Table,
  Group,
  Button,
  Rating,
  Text,
  Title,
  Loader,
  Badge,
  ScrollArea,
  TextInput,
} from "@mantine/core";

type Review = {
  id: string;
  rating: number;
  review_message: string;
  created_at: string;
  owner_id: string;
  minder_id: string;
  owner_name?: string;
  minder_name?: string;
};

export default function AdminReviews() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [filtered, setFiltered] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const handleDelete = async (id: string) => {
    const confirmDelete = confirm("Are you sure you want to delete this review?");
    if (!confirmDelete) return;
  
    const { error } = await supabase.from("reviews").delete().eq("id", id);
    if (error) {
        console.error("Failed to delete review:", error);
        return;
    }
    setReviews(prev => prev.filter(r => r.id !== id));
    setFiltered(prev => prev.filter(r => r.id !== id));
    };

  useEffect(() => {
    const fetchReviews = async () => {
      setLoading(true);

      const { data, error } = await supabase
        .from("reviews")
        .select("*")
        .order("created_at", { ascending: false });

      if (error || !data) {
        console.error("Error fetching reviews:", error);
        setLoading(false);
        return;
      }

      // Get all unique user IDs (owner and minder)
      const ownerIds = Array.from(new Set(data.map((r) => r.owner_id)));
      const minderIds = Array.from(new Set(data.map((r) => r.minder_id)));
      const allUserIds = Array.from(new Set([...ownerIds, ...minderIds]));

      // Fetch names from profiles
      const { data: profiles, error: profileError } = await supabase
        .from("profiles")
        .select("id, full_name")
        .in("id", allUserIds);

      if (profileError || !profiles) {
        console.error("Error fetching names:", profileError);
        setLoading(false);
        return;
      }

      const nameMap: Record<string, string> = {};
      profiles.forEach((p) => {
        nameMap[p.id] = p.full_name;
      });

      // Add names to each review
      const mapped = data.map((r) => ({
        ...r,
        owner_name: nameMap[r.owner_id] || "Unknown",
        minder_name: nameMap[r.minder_id] || "Unknown",
      }));

      setReviews(mapped);
      setFiltered(mapped);
      setLoading(false);
    };

    fetchReviews();
  }, []);

  useEffect(() => {
    if (!search) return setFiltered(reviews);
    const s = search.toLowerCase();
    setFiltered(
      reviews.filter(
        (r) =>
          r.owner_name?.toLowerCase().includes(s) ||
          r.minder_name?.toLowerCase().includes(s) ||
          r.review_message?.toLowerCase().includes(s)
      )
    );
  }, [search, reviews]);

  if (loading) return <Loader />;

  return (
    <ScrollArea>
      <Title order={3} mb="md">All Reviews</Title>
      <TextInput
        placeholder="Search by owner, minder, or message"
        value={search}
        onChange={(e) => setSearch(e.currentTarget.value)}
        mb="md"
      />
      <Table striped withTableBorder highlightOnHover>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>Rating</Table.Th>
            <Table.Th>Owner</Table.Th>
            <Table.Th>Minder</Table.Th>
            <Table.Th>Message</Table.Th>
            <Table.Th>Date</Table.Th>
            <Table.Th>Status</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {filtered.length === 0 ? (
            <Table.Tr>
              <Table.Td colSpan={6}>
                <Text>No reviews found.</Text>
              </Table.Td>
            </Table.Tr>
          ) : (
            filtered.map((r) => (
              <Table.Tr key={r.id}>
                <Table.Td>
                  <Rating value={r.rating} readOnly />
                </Table.Td>
                <Table.Td>{r.owner_name}</Table.Td>
                <Table.Td>{r.minder_name}</Table.Td>
                <Table.Td>{r.review_message}</Table.Td>
                <Table.Td>{new Date(r.created_at).toLocaleString()}</Table.Td>
                <Table.Td>
                    <Group gap="xs">
                        {r.rating <= 2 ? (
                        <Badge color="red">Flag</Badge>
                        ) : (
                        <Badge color="green">Okay</Badge>
                        )}

                        <Button
                        size="xs"
                        color="red"
                        variant="light"
                        onClick={() => handleDelete(r.id)}
                        >
                        Delete
                        </Button>
                    </Group>
                </Table.Td>
              </Table.Tr>
            ))
          )}
        </Table.Tbody>
      </Table>
    </ScrollArea>
  );
}