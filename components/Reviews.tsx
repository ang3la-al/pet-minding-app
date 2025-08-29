"use client";

import { useEffect, useState } from "react";
import { supabase } from "../utils/supabaseClient";
import {
  Text,
  Title,
  Stack,
  Rating,
  Button,
  Textarea,
  Modal,
} from "@mantine/core";

interface Props {
  userId: string;
  showDelete?: boolean;
  showEdit?: boolean;
  role?: "owner" | "minder";
}

type Review = {
  id: string;
  rating: number;
  review_message: string;
  created_at: string;
  minder_id: string;
  owner_id: string;
  reply_review?: string;
  minder_name?: string;
  owner_name?: string;
};

export default function ReviewsSection({ userId, showDelete = false, showEdit = false, role = "owner" }: Props) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [currentReview, setCurrentReview] = useState<Review | null>(null);
  const [editedRating, setEditedRating] = useState(0);
  const [editedMessage, setEditedMessage] = useState("");
  const [replyModalOpen, setReplyModalOpen] = useState(false);
  const [replyMessage, setReplyMessage] = useState("");

  useEffect(() => {
    const fetchReviews = async () => {
      setLoading(true);

      const query = supabase
        .from("reviews")
        .select("*")
        .order("created_at", { ascending: false });

      const { data, error } = await (
        role === "minder"
        ? query.eq("minder_id", userId)
        : query.eq("owner_id", userId)
      );

      if (error || !data) {
        console.error("Error fetching reviews:", error);
        setError("Failed to load reviews.");
        setLoading(false);
        return;
      }

      // Fetch all unique minder_ids from reviews
      const ids = Array.from(
        new Set(data.map((r) => (role === "minder" ? r.owner_id : r.minder_id)))
      );

      const { data: profiles, error: profileError } = await supabase
        .from("profiles")
        .select("id, full_name")
        .in("id", ids);

      if (profileError || !profiles) {
        console.error("Error fetching names:", profileError);
        setError("Failed to load reviews.");
        setLoading(false);
        return;
      }

      const profilesMap: Record<string, string> = {};
      profiles.forEach((p) => {
        profilesMap[p.id] = p.full_name;
      });

      // Attach name based on role
      const namedReviews = data.map((review) => ({
        ...review,
        ...(role === "minder"
          ? { owner_name: profilesMap[review.owner_id] || "Unknown" }
          : { minder_name: profilesMap[review.minder_id] || "Unknown" }),
      }));

      setReviews(namedReviews);
      setLoading(false);
    };

    fetchReviews();
  }, [userId]);

  const handleDelete = async (id: string) => {
    const confirmed = confirm("Are you sure you want to delete this review?");
    if (!confirmed) return;
  
    const { error } = await supabase.from("reviews").delete().eq("id", id);
    if (error) {
      console.error("Delete failed:", error);
      setError("Failed to delete review.");
    } else {
      setReviews((prev) => prev.filter((r) => r.id !== id));
    }
  };

  const openEditModal = (review: Review) => {
    setCurrentReview(review);
    setEditedRating(review.rating);
    setEditedMessage(review.review_message);
    setEditModalOpen(true);
  };

  const handleUpdate = async () => {
    if (!currentReview) return;

    const { error } = await supabase
      .from("reviews")
      .update({
        rating: editedRating,
        review_message: editedMessage,
      })
      .eq("id", currentReview.id);

    if (error) {
      console.error("Update failed:", error);
      setError("Failed to update review.");
    } else {
      const updated = reviews.map((r) =>
        r.id === currentReview.id
          ? { ...r, rating: editedRating, review_message: editedMessage }
          : r
      );
      setReviews(updated);
      setEditModalOpen(false);
    }
  };

  const handleReply = async () => {
    if (!currentReview) return;

    const { error } = await supabase
      .from("reviews")
      .update({ reply_review: replyMessage })
      .eq("id", currentReview.id);

    if (error) {
      console.error("Reply failed:", error);
      setError("Failed to submit reply.");
    } else {
      const updated = reviews.map((r) =>
        r.id === currentReview.id ? { ...r, reply_review: replyMessage } : r
      );
      setReviews(updated);
      setReplyModalOpen(false);
      setReplyMessage("");
    }
  };

  if (loading) return <Text>Loading reviews...</Text>;
  if (error) return <Text>{error}</Text>;
  if (reviews.length === 0) return <Text>No Reviews.</Text>;

  return (
    <>
      <Stack mt="md" gap="md">
        {reviews.map((review) => (
          <Stack
            key={review.id}
            gap="xs"
            style={{
              border: "1px solid #ddd",
              borderRadius: 8,
              padding: "1rem",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Rating value={review.rating} readOnly />
              <div style={{ display: "flex", gap: "0.5rem" }}>
                {showEdit && (
                  <Button size="xs" onClick={() => openEditModal(review)}>
                    Edit
                  </Button>
                )}
                {showDelete && (
                  <Button
                    size="xs"
                    color="red"
                    onClick={() => handleDelete(review.id)}
                  >
                    Delete
                  </Button>
                )}
              </div>
            </div>

            <Title size="md">
              {role === "owner" ? review.minder_name : review.owner_name}
            </Title>

            <Text>{review.review_message}</Text>
            <Text size="xs">
              {new Date(review.created_at).toLocaleString()}
            </Text>

            {/* Display reply if exists */}
            {review.reply_review && (
              <Text size="sm">
                <strong>Reply:</strong> {review.reply_review}
              </Text>
            )}

            {/* Minder reply button */}
            {role === "minder" && !review.reply_review && (
              <Button
                size="xs"
                variant="light"
                onClick={() => {
                  setCurrentReview(review);
                  setReplyMessage("");
                  setReplyModalOpen(true);
                }}
              >
                Reply to Review
              </Button>
            )}
          </Stack>
        ))}
      </Stack>

      {/* Edit Modal */}
      <Modal
        opened={editModalOpen}
        onClose={() => {
          setEditModalOpen(false);
          setError("");
        }}
        title="Edit Review"
        centered
      >
        <Stack>
          <Rating value={editedRating} onChange={setEditedRating} />
          <Textarea
            value={editedMessage}
            onChange={(e) => setEditedMessage(e.target.value)}
            minRows={3}
          />
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem" }}>
            <Button variant="light" onClick={() => setEditModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdate}>Save</Button>
          </div>
        </Stack>
      </Modal>


      {/* Reply Modal */}
      <Modal
        opened={replyModalOpen}
        onClose={() => {
          setReplyModalOpen(false)
          setError("");
        }}
        title="Reply to Review"
        centered
      >
        <Stack>
          <Textarea
            value={replyMessage}
            onChange={(e) => setReplyMessage(e.currentTarget.value)}
            placeholder="Write your reply..."
            minRows={3}
          />
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.5rem" }}>
            <Button variant="light" onClick={() => setReplyModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleReply}>Submit Reply</Button>
          </div>
        </Stack>
      </Modal>
    </>
  );
}