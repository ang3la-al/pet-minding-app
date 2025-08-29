"use client";

import { 
  Text, Title, Container, Button, Divider, Table, ActionIcon, 
  Group, Modal, TextInput, Select, Textarea, MultiSelect, 
  Image, Avatar, Flex, Box, rem,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconEdit, IconTrash, IconPhoto, IconUpload, IconX } from "@tabler/icons-react";
import { Dropzone, IMAGE_MIME_TYPE } from '@mantine/dropzone';
import { useAuth } from "../../utils/useAuth";
import { redirect } from "next/navigation";
import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { supabase } from "../../utils/supabaseClient";
import Layout from "../../components/Layout";
import { useRouter } from "next/navigation";

interface Pet {
  id: string;
  ownerid: string;
  petname: string;
  species: string;
  behaviour: string[];
  location: string;
  notes: string;
  image_url: string | null;
}

const BEHAVIOUR_OPTIONS = [
  { value: 'friendly', label: 'Friendly' },
  { value: 'shy', label: 'Shy' },
  { value: 'aggressive', label: 'Aggressive' },
  { value: 'playful', label: 'Playful' },
  { value: 'anxious', label: 'Anxious' },
  { value: 'calm', label: 'Calm' },
];

const SPECIES_OPTIONS = [
  { value: 'dog', label: 'Dog' },
  { value: 'cat', label: 'Cat' },
  { value: 'bird', label: 'Bird' },
  { value: 'rabbit', label: 'Rabbit' },
  { value: 'fish', label: 'Fish' },
  { value: 'reptile', label: 'Reptile' },
  { value: 'other', label: 'Other' },
];

const INITIAL_FORM_VALUES = {
  petname: "",
  species: "",
  behaviour: [] as string[],
  location: "",
  notes: "",
  image_url: null as string | null,
};

export default function OwnerDashboard() {
  const { user, profile, loading } = useAuth();
  const [pets, setPets] = useState<Pet[]>([]);
  const [opened, { open, close }] = useDisclosure(false);
  const [editOpened, { open: openEdit, close: closeEdit }] = useDisclosure(false);
  const [currentPet, setCurrentPet] = useState<Pet | null>(null);
  const [formValues, setFormValues] = useState(INITIAL_FORM_VALUES);
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const router = useRouter();
  const [bookings, setBookings] = useState<any[]>([]);


  // Redirect if user is not an owner
  useEffect(() => {
    if (!loading && (!user || profile?.user_type !== "owner")) {
      redirect("/" + profile?.user_type);
    }
  }, [user, profile, loading]);

  // Load pets when user is available
  useEffect(() => {
    if (user && profile?.user_type === "owner") {
      fetchPets();
    }
  }, [user, profile]);

  const fetchPets = useCallback(async () => {
    if (!user?.id) return;

    const { data, error } = await supabase
      .from('pets')
      .select('*')
      .eq('ownerid', user.id);

    if (error) {
      console.error('Error fetching pets:', error);
    } else {
      setPets(data || []);
    }
  }, [user?.id]);

  const handleInputChange = useCallback((field: string, value: string | string[]) => {
    setFormValues(prev => ({ ...prev, [field]: value }));
  }, []);

  const uploadImage = useCallback(async (file: File) => {
    if (!user?.id) return null;

    try {
      setUploading(true);
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `${user.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('pet-images')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('pet-images')
        .getPublicUrl(filePath);

      return publicUrl;
    } catch (error) {
      console.error('Error uploading image:', error);
      return null;
    } finally {
      setUploading(false);
    }
  }, [user?.id]);

  const deleteImage = useCallback(async (imageUrl: string) => {
    if (!user?.id) return;

    try {
      const path = imageUrl.split('/').pop();
      const { error } = await supabase.storage
        .from('pet-images')
        .remove([`${user.id}/${path}`]);
      
      if (error) throw error;
    } catch (error) {
      console.error('Error deleting image:', error);
    }
  }, [user?.id]);

  const handleSubmit = useCallback(async () => {
    if (!user?.id) return;

    try {
      let imageUrl = formValues.image_url;
      
      if (files.length > 0) {
        if (currentPet?.image_url) {
          await deleteImage(currentPet.image_url);
        }
        
        imageUrl = await uploadImage(files[0]);
      }

      const petData = {
        ...formValues,
        image_url: imageUrl
      };

      if (currentPet) {
        const { error } = await supabase
          .from('pets')
          .update(petData)
          .eq('id', currentPet.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('pets')
          .insert({
            ownerid: user.id,
            ...petData
          });

        if (error) throw error;
      }

      await fetchPets();
      currentPet ? closeEdit() : close();
      setFiles([]);
    } catch (error) {
      console.error('Error saving pet:', error);
    }
  }, [user, formValues, files, currentPet, fetchPets, deleteImage, uploadImage, closeEdit, close]);

  const handleDelete = useCallback(async (pet: Pet) => {
    if (!confirm('Are you sure you want to delete this pet?')) return;

    try {
      if (pet.image_url) {
        await deleteImage(pet.image_url);
      }

      const { error } = await supabase
        .from('pets')
        .delete()
        .eq('id', pet.id);

      if (error) throw error;

      await fetchPets();
    } catch (error) {
      console.error('Error deleting pet:', error);
    }
  }, [deleteImage, fetchPets]);

  const openEditModal = useCallback((pet: Pet) => {
    setCurrentPet(pet);
    setFormValues({
      petname: pet.petname,
      species: pet.species,
      behaviour: pet.behaviour,
      location: pet.location,
      notes: pet.notes || "",
      image_url: pet.image_url
    });
    setFiles([]);
    openEdit();
  }, [openEdit]);

  const resetForm = useCallback(() => {
    setCurrentPet(null);
    setFormValues(INITIAL_FORM_VALUES);
    setFiles([]);
  }, []);

  const handleAddPetClick = useCallback(() => {
    resetForm();
    open();
  }, [resetForm, open]);

  const previews = useMemo(() => files.map((file, index) => {
    const imageUrl = URL.createObjectURL(file);
    return (
      <Box key={index} pos="relative" maw={200} mx="auto">
        <Image
          src={imageUrl}
          alt={`Pet preview ${index}`}
          maw={200}
          mah={200}
          fit="cover"
        />
        <ActionIcon
          pos="absolute"
          top={5}
          right={5}
          color="red"
          variant="filled"
          size="sm"
          onClick={() => setFiles(files.filter((_, i) => i !== index))}
          aria-label="Remove image"
        >
          <IconX size={14} />
        </ActionIcon>
      </Box>
    );
  }), [files]);

  const renderDropzone = useCallback(() => (
    <Dropzone
      onDrop={(newFiles) => setFiles(newFiles.slice(0, 1))}
      onReject={() => alert('File rejected - please upload an image (max 5MB)')}
      maxSize={5 * 1024 ** 2}
      accept={IMAGE_MIME_TYPE}
      maxFiles={1}
      loading={uploading}
      aria-label="Pet image upload"
    >
      <Group justify="center" gap="xl" style={{ minHeight: rem(100), pointerEvents: 'none' }}>
        <Dropzone.Accept>
          <IconUpload size={32} stroke={1.5} />
        </Dropzone.Accept>
        <Dropzone.Reject>
          <IconX size={32} stroke={1.5} />
        </Dropzone.Reject>
        <Dropzone.Idle>
          <IconPhoto size={32} stroke={1.5} />
        </Dropzone.Idle>
        <div>
          <Text size="xl" inline>
            Drag image here or click to select
          </Text>
          <Text size="sm" c="dimmed" inline mt={7}>
            Upload one image (max 5MB)
          </Text>
        </div>
      </Group>
    </Dropzone>
  ), [uploading]);

  const renderImagePreview = useCallback((imageUrl: string | null, onRemove: () => void) => (
    <Box pos="relative" maw={200} mx="auto">
      {imageUrl ? (
        <Image
          src={imageUrl}
          alt="Current pet image"
          maw={200}
          mah={200}
          fit="cover"
        />
      ) : (
        <Avatar color="blue" size={200} radius="sm">
          <IconPhoto size={64} />
        </Avatar>
      )}
      <ActionIcon
        pos="absolute"
        top={5}
        right={5}
        color="red"
        variant="filled"
        size="sm"
        onClick={onRemove}
        aria-label="Remove image"
      >
        <IconX size={14} />
      </ActionIcon>
    </Box>
  ), []);

  const fetchBookings = useCallback(async () => {
    if (!user?.id) return;
    const {data, error} = await supabase
    .from('bookings')
    .select('*')
    .eq('owner_id', user.id)
    .eq('accepted', true)
    .eq('paid', false);
    setBookings(data || []);
  }, [user?.id]);


  useEffect(() => {
    fetchBookings();
  }, [user]);

  const payment = useCallback(async (booking: any) => {
    const {error} = await supabase
    .from('bookings').update({paid: true}).eq('booking_id', booking.booking_id);
    router.push(`/payment_dummy?totPrice=${booking.price}&booking_id=${booking.booking_id}`);
  }, []);


  if (loading || !user || profile?.user_type !== "owner") {
    return <Layout>Loading...</Layout>;
  }

  return (
    <Layout>
      <Container py={{ base: "xl", md: "3rem" }} size="lg">
        <Title order={1} mb="sm">Owner Dashboard</Title>
        <Text mb="md">Welcome, {profile?.full_name || 'pet owner'}! Manage your pets and bookings here.</Text>

        <Divider my="md" />

        <Group justify="space-between" mb="md">
          <Title order={2}>My Pets</Title>
          <Button onClick={handleAddPetClick}>Add New Pet</Button>
        </Group>

        {pets.length > 0 ? (
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Image</Table.Th>
                <Table.Th>Name</Table.Th>
                <Table.Th>Species</Table.Th>
                <Table.Th>Behaviour</Table.Th>
                <Table.Th>Location</Table.Th>
                <Table.Th>Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {pets.map((pet) => (
                <Table.Tr key={pet.id}>
                  <Table.Td>
                    {pet.image_url ? (
                      <Avatar src={pet.image_url} size="lg" radius="sm" alt={`${pet.petname} image`} />
                    ) : (
                      <Avatar color="blue" size="lg" radius="sm">
                        <IconPhoto size={24} />
                      </Avatar>
                    )}
                  </Table.Td>
                  <Table.Td>{pet.petname}</Table.Td>
                  <Table.Td>{pet.species}</Table.Td>
                  <Table.Td>{pet.behaviour.join(', ')}</Table.Td>
                  <Table.Td>{pet.location}</Table.Td>
                  <Table.Td>
                    <Group gap="sm">
                      <ActionIcon 
                        variant="subtle" 
                        onClick={() => openEditModal(pet)}
                        aria-label={`Edit ${pet.petname}`}
                      >
                        <IconEdit size={16} />
                      </ActionIcon>
                      <ActionIcon 
                        variant="subtle" 
                        color="red" 
                        onClick={() => handleDelete(pet)}
                        aria-label={`Delete ${pet.petname}`}
                      >
                        <IconTrash size={16} />
                      </ActionIcon>
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        ) : (
          <Text>You haven't added any pets yet.</Text>
        )}

        <Divider my="md" />

        <Text mb="sm">Find the perfect Pet Minder for your pets!</Text>
        <Link href="/search">
          <Button mt="xl">Find a Pet Minder!</Button>
        </Link>

        <Divider my="md" />

        {/* Reviews Section */}
        <Title order={2}>My Reviews</Title>
        <br />
        <Text mb="sm">See all the reviews you've written for minders.</Text>
        <Link href="/review/my-reviews">
          <Button>View My Reviews</Button>
        </Link>

        {/* Add Pet Modal */}
        <Modal 
          opened={opened} 
          onClose={close} 
          title="Add New Pet" 
          size="lg"
          aria-labelledby="add-pet-modal-title"
        >
          <Flex direction="column" gap="md">
            {previews.length > 0 ? previews : renderDropzone()}

            <TextInput
              label="Pet Name"
              value={formValues.petname}
              onChange={(e) => handleInputChange('petname', e.target.value)}
              required
              aria-required="true"
            />
            <Select
              label="Species"
              data={SPECIES_OPTIONS}
              value={formValues.species}
              onChange={(value) => handleInputChange('species', value || '')}
              required
              aria-required="true"
            />
            <MultiSelect
              label="Behaviour"
              data={BEHAVIOUR_OPTIONS}
              value={formValues.behaviour}
              onChange={(value) => handleInputChange('behaviour', value)}
            />
            <TextInput
              label="Location"
              value={formValues.location}
              onChange={(e) => handleInputChange('location', e.target.value)}
            />
            <Textarea
              label="Notes"
              value={formValues.notes}
              onChange={(e) => handleInputChange('notes', e.target.value)}
            />
            <Button 
              fullWidth 
              onClick={handleSubmit}
              loading={uploading}
              disabled={!formValues.petname || !formValues.species}
              mt="md"
            >
              Save Pet
            </Button>
          </Flex>
        </Modal>

        {/* Edit Pet Modal */}
        <Modal 
          opened={editOpened} 
          onClose={closeEdit} 
          title="Edit Pet" 
          size="lg"
          aria-labelledby="edit-pet-modal-title"
        >
          <Flex direction="column" gap="md">
            {previews.length > 0 ? (
              previews
            ) : formValues.image_url ? (
              renderImagePreview(formValues.image_url, () => setFormValues({...formValues, image_url: null}))
            ) : (
              renderDropzone()
            )}

            <TextInput
              label="Pet Name"
              value={formValues.petname}
              onChange={(e) => handleInputChange('petname', e.target.value)}
              required
              aria-required="true"
            />
            <Select
              label="Species"
              data={SPECIES_OPTIONS}
              value={formValues.species}
              onChange={(value) => handleInputChange('species', value || '')}
              required
              aria-required="true"
            />
            <MultiSelect
              label="Behaviour"
              data={BEHAVIOUR_OPTIONS}
              value={formValues.behaviour}
              onChange={(value) => handleInputChange('behaviour', value)}
            />
            <TextInput
              label="Location"
              value={formValues.location}
              onChange={(e) => handleInputChange('location', e.target.value)}
            />
            <Textarea
              label="Notes"
              value={formValues.notes}
              onChange={(e) => handleInputChange('notes', e.target.value)}
            />
            <Button 
              fullWidth 
              onClick={handleSubmit}
              loading={uploading}
              disabled={!formValues.petname || !formValues.species}
              mt="md"
            >
              Update Pet
            </Button>
          </Flex>
        </Modal>

        <Divider w="100%" my="sm" />

        <Box mt="md">
          <Link href="/chat" passHref>
            <Button>Go to Chat</Button>
          </Link>
        </Box>

        <Divider w="100%" my="sm" />

        <Box mt="md">
          <Link href="/faq" passHref>
            <Button>Click for Frequently Asked Questions</Button>
          </Link>
        </Box>

        <Divider w="100%" my="sm" />

        <Box mt="md">
          <Title mb="sm" order={3}>Pay your bookings</Title>
          <Table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Time</th>
                <th>Price</th>
                <th>Pet type</th>
                <th> </th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr>
                  <td>{new Date(booking.date).toLocaleDateString()}</td>
                  <td>{booking.time}</td>
                  <td>{booking.price}£</td>
                  <td>{booking.pet}</td>
                  <td>
                    <Button onClick={() => payment(booking)}>Pay</Button>
                  </td>
                </tr>
              )
            )}
            </tbody>
          </Table>
        </Box>
        
      </Container>
    </Layout>
  );
}