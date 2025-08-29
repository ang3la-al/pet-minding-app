"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Layout from "../../components/Layout";
import {
  Text,
  Textarea,
  Button,
  Container,
  Title,
  Rating,
  Stack,
  Loader,
  Notification,
} from "@mantine/core";
import { useAuth } from "../../utils/useAuth";
import { supabase } from "../../utils/supabaseClient";

export default function ReviewPage() {
  const { user, profile, loading } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();

  const bookingId = searchParams.get("booking_id");

  const [rating, setRating] = useState(0);
  const [reviewMessage, setReviewMessage] = useState("");
  const [minderId, setMinderId] = useState<string | null>(null);
  const [fetchingBooking, setFetchingBooking] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchMinderId = async () => {
      console.log("bookingId:", bookingId);
      console.log("user:", user);
  
      const { data, error } = await supabase
        .from("bookings")
        .select("minder_id, owner_id")
        .eq("booking_id", bookingId)
        .single();
  
      if (error || !data) {
        console.error("Booking fetch error:", error);
        setError("Failed to fetch booking details.");
        setFetchingBooking(false);
        return;
      }
  
      if (data.owner_id !== user!.id) {
        setError("You are not authorised to review this booking.");
        setFetchingBooking(false);
        return;
      }
  
      setMinderId(data.minder_id);
      setFetchingBooking(false);
    };
  
    if (!loading && user && bookingId) {
      fetchMinderId();
    }
  }, [bookingId, user, loading]);

  const handleSubmit = async () => {
    if (!rating || !reviewMessage) {
      setError("Please provide a rating and review message.");
      return;
    }

    if (!minderId || !user?.id) {
      setError("Missing review details.");
      return;
    }

    setSubmitting(true);
    setError("");

    const { error: insertError } = await supabase.from("reviews").insert([
      {
        rating,
        review_message: reviewMessage,
        owner_id: user.id,
        minder_id: minderId,
        booking_id: bookingId,
      },
    ]);

    if (insertError) {
      console.error(insertError);
      setError("Error submitting review.");
      setSubmitting(false);
      return;
    }

    // Redirect to owner dashboard after submission
    router.push("/owner");
  };

  if (loading || fetchingBooking) {
    return (
      <Layout>
        <Container size="sm" mt="xl">
          <Loader />
        </Container>
      </Layout>
    );
  }

  if (!bookingId || error) {
    return (
      <Layout>
        <Container size="sm" mt="xl">
          <Notification color="red" title="Error">
            {error || "Missing or invalid booking ID."}
          </Notification>
        </Container>
      </Layout>
    );
  }

  return (
    <Layout>
      <Container size="sm" mt="xl">
        <Title order={2}>Leave a Review</Title>
        <Stack mt="md">
          <Rating value={rating} onChange={setRating} size="lg" />
          <Textarea
            label="Your Review"
            placeholder="Write your thoughts here..."
            value={reviewMessage}
            onChange={(event) => setReviewMessage(event.currentTarget.value)}
            minRows={4}
          />
          <Button onClick={handleSubmit} color="blue" loading={submitting}>
            Submit Review
          </Button>
          {error && <Text color="red">{error}</Text>}
        </Stack>
      </Container>
    </Layout>
  );
}