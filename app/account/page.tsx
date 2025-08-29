"use client";

import {
  Container, Text, Card, Avatar, TextInput, Select, Button, Group,
  Flex, Divider, Stack, Grid, Title, Box, Modal, Image, Badge,
  Notification, ActionIcon
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { Dropzone, IMAGE_MIME_TYPE } from "@mantine/dropzone";
import { DateInput } from "@mantine/dates";
import { useAuth } from "../../utils/useAuth";
import { useRouter } from "next/navigation";
import { useEffect, useState, useCallback, useMemo } from "react";
import { supabase } from "../../utils/supabaseClient";
import Layout from "../../components/Layout";
import { showNotification } from "@mantine/notifications";
import { IconLogout, IconTrash, IconEye, IconX, IconCheck } from "@tabler/icons-react";

interface Profile {
  id: string;
  username: string | null;
  user_type: string | null;
  dob: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  postcode: string | null;
  full_name: string | null;
  avatar_url: string | null;
  verified: boolean;
  verification_status: 'pending' | 'approved' | 'rejected' | null;
  verification_doc_url: string | null;
}

type ProfileFormValues = {
  full_name: string;
  username: string;
  dob: Date | null;
  email: string;
  phone: string;
  city: string;
  postcode: string;
  user_type: string;
};

const USER_TYPE_OPTIONS = [
  { value: "owner", label: "Owner" },
  { value: "minder", label: "Minder" },
];

const MAX_FILE_SIZE = 5 * 1024 ** 2; // 5MB

const DetailItem = ({ label, value }: { label: string; value: string | null | undefined }) => (
  <Group gap="sm" justify="space-between" wrap="nowrap">
    <Text fw={500} c="dimmed" style={{ minWidth: 120 }}>{label}:</Text>
    <Text>{value ?? 'Not set'}</Text>
  </Group>
);

const validateForm = (values: ProfileFormValues) => {
  const errors: Partial<Record<keyof ProfileFormValues, string>> = {};
  if (!values.full_name) errors.full_name = "Full name is required";
  if (values.username.length < 4) errors.username = "Username must be at least 4 characters";
  if (!values.dob) errors.dob = "Date of birth is required";
  if (!/^\S+@\S+$/.test(values.email)) errors.email = "Invalid email";
  if (!/^[0-9]{10,15}$/.test(values.phone)) errors.phone = "Invalid phone number";
  if (!values.city) errors.city = "City is required";
  if (!values.postcode) errors.postcode = "Postcode is required";
  return errors;
};

export default function AccountPage() {
  const { user, profile, loading, signOut } = useAuth();
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [verificationFile, setVerificationFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [verificationModalOpen, setVerificationModalOpen] = useState(false);
  const [verificationPreview, setVerificationPreview] = useState<string | null>(null);

  const form = useForm<ProfileFormValues>({
    initialValues: {
      full_name: "",
      username: "",
      dob: null,
      email: "",
      phone: "",
      city: "",
      postcode: "",
      user_type: "",
    },
    validate: validateForm,
  });

  const avatarPreview = useMemo(() => {
    return avatarFile ? URL.createObjectURL(avatarFile) : profile?.avatar_url || null;
  }, [avatarFile, profile?.avatar_url]);

  // Redirect if not authenticated
  useEffect(() => {
    if (!loading && !user) router.push("/");
  }, [user, loading, router]);

  // Initialize form with profile data
  useEffect(() => {
    if (profile) {
      form.setValues({
        full_name: profile.full_name || "",
        username: profile.username || "",
        dob: profile.dob ? new Date(profile.dob) : null,
        email: profile.email || "",
        phone: profile.phone || "",
        city: profile.city || "",
        postcode: profile.postcode || "",
        user_type: profile.user_type || "",
      });
    }
  }, [profile]);

  // Clean up object URLs
  useEffect(() => {
    return () => {
      if (verificationPreview) URL.revokeObjectURL(verificationPreview);
    };
  }, [verificationPreview]);

  const uploadAvatar = useCallback(async (file: File) => {
    if (!user?.id) return null;

    const fileExt = file.name.split(".").pop();
    const fileName = `${user.id}.${fileExt}`;
    const filePath = `${fileName}`;

    const { error } = await supabase.storage
      .from("avatars")
      .upload(filePath, file, { cacheControl: "3600", upsert: true });

    if (error) throw error;

    return supabase.storage
      .from("avatars")
      .getPublicUrl(filePath)
      .data.publicUrl;
  }, [user?.id]);

  const uploadVerificationDoc = useCallback(async (file: File) => {
    if (!user?.id) return null;

    const fileExt = file.name.split(".").pop();
    const fileName = `verification_${Date.now()}.${fileExt}`;
    const filePath = `${user.id}/${fileName}`;

    const { error } = await supabase.storage
      .from("id-verifications")
      .upload(filePath, file);

    if (error) throw error;

    return supabase.storage
      .from("id-verifications")
      .getPublicUrl(filePath)
      .data.publicUrl;
  }, [user?.id]);

  const updateProfile = useCallback(async (
    values: ProfileFormValues,
    avatarUrl: string | null,
    verificationUrl: string | null
  ) => {
    if (!user?.id) return;

    const updates = {
      full_name: values.full_name,
      username: values.username,
      dob: values.dob?.toISOString() || null,
      email: values.email,
      phone: values.phone,
      city: values.city,
      postcode: values.postcode,
      user_type: values.user_type,
      ...(avatarUrl && { avatar_url: avatarUrl }),
      ...(verificationUrl && {
        verification_doc_url: verificationUrl,
        verification_status: 'pending'
      }),
    };

    const { error } = await supabase
      .from("profiles")
      .update(updates)
      .eq("id", user.id);

    if (error) throw error;
  }, [user?.id]);

  const handleDeleteAccount = useCallback(async () => {
    if (!user || !window.confirm("Are you sure you want to delete your account? This action cannot be undone.")) return;

    try {
      const { error } = await supabase.from("profiles").delete().eq("id", user.id);
      if (error) throw error;

      await signOut();
      showNotification({
        title: "Account Deleted",
        message: "Your account has been successfully deleted.",
        color: "red"
      });
      router.push("/");
    } catch (err: unknown) {
      console.error("Error deleting account:", err);
      showNotification({
        title: "Error",
        message: err instanceof Error ? err.message : "Failed to delete your account",
        color: "red"
      });
    }
  }, [user, signOut, router]);

  const handleSubmit = useCallback(async (values: ProfileFormValues) => {
    if (!user) return;
    setIsUploading(true);

    try {
      const avatarUrl = avatarFile ? await uploadAvatar(avatarFile) : null;
      const verificationUrl = verificationFile ? await uploadVerificationDoc(verificationFile) : null;

      await updateProfile(values, avatarUrl, verificationUrl);
      setIsEditing(false);
      setAvatarFile(null);
      setVerificationFile(null);

      showNotification({
        title: "Success",
        message: verificationUrl ?
          "Verification document submitted for review" :
          "Profile updated successfully!",
        color: "teal",
      });
    } catch (err: unknown) {
      console.error("Error updating profile:", err);
      showNotification({
        title: "Error",
        message: err instanceof Error ? err.message : "Failed to update profile",
        color: "red",
      });
    } finally {
      setIsUploading(false);
    }
  }, [user, avatarFile, verificationFile, uploadAvatar, uploadVerificationDoc, updateProfile]);

  const handleAvatarDrop = useCallback((files: File[]) => {
    setAvatarFile(files[0]);
  }, []);

  const handleVerificationDrop = useCallback((files: File[]) => {
    const file = files[0];
    setVerificationFile(file);
    setVerificationPreview(URL.createObjectURL(file));
  }, []);

  const handleEditToggle = useCallback(() => {
    setIsEditing(prev => {
      if (prev) {
        // Reset changes when canceling edit
        setAvatarFile(null);
        setVerificationFile(null);
      }
      return !prev;
    });
  }, []);

  const formFields = [
    { id: 'full_name', label: 'Full Name', span: 6 },
    { id: 'username', label: 'Username', span: 6 },
    { id: 'dob', label: 'Date of Birth', span: 6, component: DateInput, props: { valueFormat: "DD MMM YYYY" } },
    { id: 'email', label: 'Email', span: 6 },
    { id: 'phone', label: 'Phone', span: 6 },
    { id: 'city', label: 'City', span: 6 },
    { id: 'postcode', label: 'Postcode', span: 6 },
    { id: 'user_type', label: 'User Type', span: 6, component: Select, props: { data: USER_TYPE_OPTIONS } },
  ];

  const profileDetails = [
    { label: 'Full Name', value: profile?.full_name },
    { label: 'Username', value: profile?.username },
    { label: 'Date of Birth', value: profile?.dob ? new Date(profile.dob).toLocaleDateString() : null },
    { label: 'Email', value: profile?.email },
    { label: 'Phone', value: profile?.phone },
    { label: 'City', value: profile?.city },
    { label: 'Postcode', value: profile?.postcode },
    { label: 'User Type', value: profile?.user_type },
    {
      label: 'Verification Status',
      value: profile?.verified 
        ? "Verified" 
        : profile?.verification_status === 'pending' 
          ? "Pending review" 
          : profile?.verification_status === 'rejected' 
            ? "Rejected" 
            : "Not verified"
    },
  ];

  const renderFormFields = useMemo(() => (
    <Grid gutter="md">
      {formFields.map((field) => (
        <Grid.Col key={field.id} span={{ base: 12, sm: field.span }}>
          {field.component ? (
            <field.component
              label={field.label}
              required
              {...form.getInputProps(field.id)}
              {...field.props}
            />
          ) : (
            <TextInput
              label={field.label}
              required
              {...form.getInputProps(field.id)}
            />
          )}
        </Grid.Col>
      ))}

      {/* Verification Section */}
      {!profile?.verified && (
        <Grid.Col span={12}>
          <Box mb="md">
            <Text fw={500} mb="xs">ID Verification</Text>
            {profile?.verification_status === 'pending' ? (
              <Text c="orange">Verification pending approval</Text>
            ) : profile?.verification_status === 'rejected' && profile.verification_doc_url ? (
              <Group mb="sm">
                <Text c="red">Verification rejected</Text>
                <Button
                  variant="subtle"
                  size="sm"
                  leftSection={<IconEye size={14} />}
                  onClick={() => setVerificationModalOpen(true)}
                >
                  View Previous Submission
                </Button>
              </Group>
            ) : null}

            <Dropzone
              onDrop={handleVerificationDrop}
              accept={IMAGE_MIME_TYPE}
              maxSize={MAX_FILE_SIZE}
              maxFiles={1}
              disabled={profile?.verification_status === 'pending'}
            >
              <Group justify="center" gap="xl" mih={120} style={{ pointerEvents: 'none' }}>
                {verificationPreview ? (
                  <Box pos="relative">
                    <Image
                      src={verificationPreview}
                      width={200}
                      alt="ID verification preview"
                      radius="sm"
                    />
                    <ActionIcon
                      pos="absolute"
                      top={5}
                      right={5}
                      color="red"
                      variant="filled"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        setVerificationPreview(null);
                        setVerificationFile(null);
                      }}
                    >
                      <IconX size={14} />
                    </ActionIcon>
                  </Box>
                ) : (
                  <div>
                    <Text ta="center">Upload government-issued ID</Text>
                    <Text ta="center" size="sm" c="dimmed">
                      (Driver's license, passport, etc.)
                    </Text>
                  </div>
                )}
              </Group>
            </Dropzone>
          </Box>
        </Grid.Col>
      )}
    </Grid>
  ), [form, profile, handleVerificationDrop, verificationPreview]);

  const renderProfileDetails = useMemo(() => (
    <Stack gap="sm">
      {profileDetails.map((item) => (
        <DetailItem key={item.label} label={item.label} value={item.value} />
      ))}

      {profile?.verification_doc_url && (
        <Button
          variant="outline"
          mt="sm"
          leftSection={<IconEye size={16} />}
          onClick={() => setVerificationModalOpen(true)}
        >
          View Verification Document
        </Button>
      )}
    </Stack>
  ), [profile]);

  if (loading) return <Layout>Loading...</Layout>;
  if (!user || !profile) return null;

  return (
    <Layout>
      <Container size="lg" py="xl">
        <Card shadow="sm" padding="lg" radius="md" withBorder>
          <Flex gap="xl" direction={{ base: 'column', md: 'row' }}>
            {/* Avatar Section */}
            <Box maw={300} mx="auto">
              <Stack align="center" gap="md">
                <Avatar
                  src={avatarPreview}
                  size={150}
                  radius="100%"
                  alt="Profile picture"
                />
                {isEditing && (
                  <Dropzone
                    onDrop={handleAvatarDrop}
                    accept={IMAGE_MIME_TYPE}
                    maxSize={MAX_FILE_SIZE}
                    maxFiles={1}
                    w="100%"
                  >
                    <Text ta="center" size="sm">Upload new photo</Text>
                  </Dropzone>
                )}
                <Title order={3} ta="center">
                  {profile.full_name || "No Name"}
                </Title>
                {!isEditing && (
                  <Button fullWidth onClick={handleEditToggle} variant="light">
                    Edit Profile
                  </Button>
                )}
              </Stack>
            </Box>

            {/* Form Section */}
            <Box style={{ flex: 1 }}>
              <Title order={3} mb="md">Account Details</Title>

              {isEditing ? (
                <form onSubmit={form.onSubmit(handleSubmit)}>
                  {renderFormFields}
                  <Group mt="xl" justify="space-between">
                    <Button variant="default" onClick={handleEditToggle}>
                      Cancel
                    </Button>
                    <Button type="submit" loading={isUploading}>
                      Save Changes
                    </Button>
                  </Group>
                </form>
              ) : renderProfileDetails}

              <Divider my="md" />

              <Group grow>
                <Button
                  variant="light"
                  color="red"
                  onClick={handleDeleteAccount}
                  leftSection={<IconTrash size={16} />}
                >
                  Delete Account
                </Button>
                <Button
                  variant="outline"
                  onClick={signOut}
                  leftSection={<IconLogout size={16} />}
                >
                  Sign Out
                </Button>
              </Group>
            </Box>
          </Flex>
        </Card>
      </Container>

      {/* Verification Document Modal */}
      <Modal
        opened={verificationModalOpen}
        onClose={() => setVerificationModalOpen(false)}
        title="Verification Document"
        size="lg"
      >
        {profile?.verification_doc_url ? (
          <Image
            src={profile.verification_doc_url}
            alt="Verification document"
            radius="md"
          />
        ) : (
          <Text>No verification document available</Text>
        )}

        {profile?.verification_status === 'rejected' && (
          <Text mt="md" c="red">
            Your verification was rejected. Please upload a new document.
          </Text>
        )}
      </Modal>
    </Layout>
  );
}