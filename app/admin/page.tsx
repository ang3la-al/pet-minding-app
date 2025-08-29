"use client";

import { useEffect, useState } from "react";
import Layout from "../../components/Layout";
import {
  Text, Title, Container, Table, Button, Notification, SegmentedControl,
  Group, Switch, Divider, Modal, Image, Flex, Badge, ActionIcon,
  Card, ScrollArea, Tabs, Stack, Avatar, Loader
} from "@mantine/core";
import { useAuth } from "../../utils/useAuth";
import { redirect } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { IconEye, IconTrash, IconCheck, IconX, IconRefresh } from "@tabler/icons-react";
import AdminReviews from "../../components/AdminReviews";

const VERIFICATION_BUCKET = "id-verifications";

type UserProfile = {
  id: string;
  email: string;
  full_name: string;
  user_type: string;
  verified: boolean;
  is_suspended: boolean;
  verification_status: 'pending' | 'approved' | 'rejected';
  verification_doc_url: string | null;
  avatar_url: string | null;
  created_at: string;
};

type UserAction = 'verify' | 'reject' | 'suspend' | 'unsuspend';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function AdminDashboard() {
  const { user, profile, loading } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserProfile[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [showAdmins, setShowAdmins] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<string>('users');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [verificationModalOpen, setVerificationModalOpen] = useState(false);
  const [documentUrl, setDocumentUrl] = useState<string | null>(null);
  const [documentLoading, setDocumentLoading] = useState<boolean>(false);

  // Redirect non-admin users
  useEffect(() => {
    if (!loading && (!user || profile?.user_type !== "admin")) {
      redirect("/" + profile?.user_type);
    }
  }, [user, profile, loading]);

  // Fetch users data
  const fetchUsers = async () => {
    try {
      setActionLoading('refresh');
      const { data, error } = await supabase.from("profiles").select("*");

      if (error) throw error;

      setUsers(data || []);
      filterUsers(data || [], statusFilter, showAdmins);
      setSuccess('User list refreshed');
    } catch (err) {
      console.error("Error fetching users:", err);
      setError(err instanceof Error ? err.message : "Failed to fetch users");
    } finally {
      setActionLoading(null);
    }
  };

  // Filter users based on status
  const filterUsers = (users: UserProfile[], filter: string, showAdmins: boolean) => {
    let filtered = showAdmins ? users : users.filter(user => user.user_type !== 'admin');

    switch (filter) {
      case "verified":
        filtered = filtered.filter(user => user.verified && !user.is_suspended);
        break;
      case "unverified":
        filtered = filtered.filter(user => !user.verified && !user.is_suspended);
        break;
      case "pending":
        filtered = filtered.filter(user => user.verification_status === 'pending');
        break;
      case "suspended":
        filtered = filtered.filter(user => user.is_suspended);
        break;
    }

    setFilteredUsers(filtered);
  };

  // Apply filters when dependencies change
  useEffect(() => {
    if (users.length > 0) {
      filterUsers(users, statusFilter, showAdmins);
    }
  }, [statusFilter, showAdmins, users]);

  // Initial data fetch
  useEffect(() => {
    fetchUsers();
  }, []);

  // Handle verification document viewing
  const openVerificationModal = async (user: UserProfile) => {
    setSelectedUser(user);
    setDocumentUrl(null);
    setError(null);
    setVerificationModalOpen(true);
    setDocumentLoading(true);

    if (!user.verification_doc_url) {
      setError("No verification document available");
      setDocumentLoading(false);
      return;
    }

    try {
      const response = await fetch('/api/get-verification-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filePath: user.verification_doc_url }),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.error || `Failed to fetch secure URL (HTTP ${response.status})`);
      if (!data.signedUrl) throw new Error('No signed URL received from server.');

      setDocumentUrl(data.signedUrl);
    } catch (err) {
      console.error("Error fetching document:", err);
      setError(err instanceof Error ? err.message : "Failed to load document");
    } finally {
      setDocumentLoading(false);
    }
  };

  // Handle user actions
  const handleUserAction = async (action: UserAction, userId: string) => {
    setError(null);
    setActionLoading(`${action}-${userId}`);

    try {
      const actionMap = {
        verify: {
          updates: { verified: true, verification_status: 'approved' },
          message: 'User verified successfully'
        },
        reject: {
          updates: { verified: false, verification_status: 'rejected' },
          message: 'Verification rejected'
        },
        suspend: {
          updates: { is_suspended: true },
          message: 'User suspended successfully'
        },
        unsuspend: {
          updates: { is_suspended: false },
          message: 'User unsuspended successfully'
        }
      };

      const { error } = await supabase
        .from("profiles")
        .update(actionMap[action].updates)
        .eq("id", userId);

      if (error) throw error;

      setSuccess(actionMap[action].message);
      await fetchUsers();

      if (['verify', 'reject'].includes(action)) {
        setVerificationModalOpen(false);
      }
    } catch (err) {
      console.error(`Error ${action}ing user:`, err);
      setError(err instanceof Error ? err.message : `Failed to ${action} user`);
    } finally {
      setActionLoading(null);
    }
  };

  // Render status badge
  const getStatusBadge = (user: UserProfile) => {
    if (user.is_suspended) return <Badge color="red">Suspended</Badge>;
    if (!user.verified) {
      return user.verification_status === 'pending'
        ? <Badge color="orange">Pending Verification</Badge>
        : <Badge color="yellow">Unverified</Badge>;
    }
    return <Badge color="green">Verified</Badge>;
  };

  const pendingVerificationsCount = users.filter(u => u.verification_status === 'pending').length;

  if (loading || !user || profile?.user_type !== "admin") {
    return <Layout><Loader /></Layout>;
  }

  return (
    <Layout>
      <Container py={{ base: "xl", md: "3rem" }} size="lg">
        <Title order={1} mb="sm">Admin Dashboard</Title>

        {/* Notifications */}
        {error && (
          <Notification color="red" onClose={() => setError(null)} mb="md">
            {error}
          </Notification>
        )}

        {success && (
          <Notification color="green" onClose={() => setSuccess(null)} mb="md">
            {success}
          </Notification>
        )}

        {/* Main Tabs */}
        <Tabs
          value={activeTab}
          onChange={(value) => {
            if (value !== null) {
              setActiveTab(value);
            }
          }}
          mb="md"
        >
          <Tabs.List>
            <Tabs.Tab value="users">User Management</Tabs.Tab>
            <Tabs.Tab
              value="verifications"
              rightSection={
                pendingVerificationsCount > 0 && (
                  <Badge variant="filled" size="xs" circle>
                    {pendingVerificationsCount}
                  </Badge>
                )
              }
            >
              Verifications
            </Tabs.Tab>
            <Tabs.Tab value="reviews">Reviews</Tabs.Tab>
          </Tabs.List>
        </Tabs>

        {/* Tab Content */}
        {activeTab === 'users' && (
          <UserManagementTab
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            fetchUsers={fetchUsers}
            actionLoading={actionLoading}
            showAdmins={showAdmins}
            setShowAdmins={setShowAdmins}
            filteredUsers={filteredUsers}
            openVerificationModal={openVerificationModal}
            handleUserAction={handleUserAction}
            documentLoading={documentLoading}
            selectedUserId={selectedUser?.id || null}
            getStatusBadge={getStatusBadge}
          />
        )}

        {activeTab === 'verifications' && (        
          <VerificationsTab
            users={users}
            pendingVerificationsCount={pendingVerificationsCount}
            openVerificationModal={openVerificationModal}
            handleUserAction={handleUserAction}
            actionLoading={actionLoading}
            documentLoading={documentLoading}
            selectedUserId={selectedUser?.id || null}
          />
        )}

        {activeTab === 'reviews' && (
          <AdminReviews />
        )}

        {/* Verification Modal */}
        <VerificationModal
          opened={verificationModalOpen}
          onClose={() => {
            setVerificationModalOpen(false);
            setDocumentUrl(null);
            setSelectedUser(null);
            setError(null);
          }}
          user={selectedUser}
          documentUrl={documentUrl}
          documentLoading={documentLoading}
          error={error}
          onUserAction={handleUserAction}
          actionLoading={actionLoading}
        />
      </Container>
    </Layout>
  );
}

// Sub-components
type UserManagementTabProps = {
  statusFilter: string;
  setStatusFilter: (value: string) => void;
  fetchUsers: () => void;
  actionLoading: string | null;
  showAdmins: boolean;
  setShowAdmins: (value: boolean) => void;
  filteredUsers: UserProfile[];
  openVerificationModal: (user: UserProfile) => void;
  handleUserAction: (action: UserAction, userId: string) => void;
  documentLoading: boolean;
  selectedUserId: string | null;
  getStatusBadge: (user: UserProfile) => React.ReactNode;
};

const UserManagementTab = ({
  statusFilter,
  setStatusFilter,
  fetchUsers,
  actionLoading,
  showAdmins,
  setShowAdmins,
  filteredUsers,
  openVerificationModal,
  handleUserAction,
  documentLoading,
  selectedUserId,
  getStatusBadge
}: UserManagementTabProps) => (
  <>
    <Group mb="md" justify="space-between">
      <Group>
        <SegmentedControl
          value={statusFilter}
          onChange={setStatusFilter}
          data={[
            { label: "All", value: "all" },
            { label: "Verified", value: "verified" },
            { label: "Unverified", value: "unverified" },
            { label: "Pending", value: "pending" },
            { label: "Suspended", value: "suspended" },
          ]}
        />
        <ActionIcon
          variant="outline"
          onClick={fetchUsers}
          loading={actionLoading === 'refresh'}
        >
          <IconRefresh size={16} />
        </ActionIcon>
      </Group>
      <Switch
        label="Show Admin Accounts"
        checked={showAdmins}
        onChange={(event) => setShowAdmins(event.currentTarget.checked)}
      />
    </Group>

    <ScrollArea>
      <Table striped highlightOnHover withTableBorder withColumnBorders>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>User</Table.Th>
            <Table.Th>Type</Table.Th>
            <Table.Th>Status</Table.Th>
            <Table.Th>Actions</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {filteredUsers.length > 0 ? (
            filteredUsers.map((user) => (
              <Table.Tr key={user.id}>
                <Table.Td>
                  <Group gap="sm">
                    <Avatar src={user.avatar_url} size="sm" radius="xl" />
                    <Text fw={500}>{user.full_name || "No name"}</Text>
                  </Group>
                </Table.Td>
                <Table.Td>
                  <Badge
                    color={user.user_type === 'admin' ? 'blue' : 'gray'}
                    variant={user.user_type === 'admin' ? 'filled' : 'light'}
                  >
                    {user.user_type}
                  </Badge>
                </Table.Td>
                <Table.Td>{getStatusBadge(user)}</Table.Td>
                <Table.Td>
                  <Group gap={4} wrap="nowrap">
                    {user.verification_doc_url && (
                      <ActionIcon
                        variant="subtle"
                        color="blue"
                        onClick={() => openVerificationModal(user)}
                        loading={documentLoading && selectedUserId === user.id}
                      >
                        <IconEye size={16} />
                      </ActionIcon>
                    )}
                    {!user.verified && !user.is_suspended && (
                      <Button
                        size="xs"
                        variant="light"
                        color="green"
                        onClick={() => handleUserAction('verify', user.id)}
                        loading={actionLoading === `verify-${user.id}`}
                        leftSection={<IconCheck size={14} />}
                      >
                        Verify
                      </Button>
                    )}
                    {user.is_suspended ? (
                      <Button
                        size="xs"
                        variant="light"
                        color="blue"
                        onClick={() => handleUserAction('unsuspend', user.id)}
                        loading={actionLoading === `unsuspend-${user.id}`}
                      >
                        Unsuspend
                      </Button>
                    ) : (
                      <Button
                        size="xs"
                        variant="light"
                        color="red"
                        onClick={() => handleUserAction('suspend', user.id)}
                        loading={actionLoading === `suspend-${user.id}`}
                        leftSection={<IconX size={14} />}
                      >
                        Suspend
                      </Button>
                    )}
                  </Group>
                </Table.Td>
              </Table.Tr>
            ))
          ) : (
            <Table.Tr>
              <Table.Td colSpan={5} style={{ textAlign: 'center' }}>
                <Text c="dimmed">No users found</Text>
              </Table.Td>
            </Table.Tr>
          )}
        </Table.Tbody>
      </Table>
    </ScrollArea>
  </>
);

type VerificationsTabProps = {
  users: UserProfile[];
  pendingVerificationsCount: number;
  openVerificationModal: (user: UserProfile) => void;
  handleUserAction: (action: UserAction, userId: string) => void;
  actionLoading: string | null;
  documentLoading: boolean;
  selectedUserId: string | null;
};

const VerificationsTab = ({
  users,
  pendingVerificationsCount,
  openVerificationModal,
  handleUserAction,
  actionLoading,
  documentLoading,
  selectedUserId
}: VerificationsTabProps) => {
  const pendingUsers = users.filter(u => u.verification_status === 'pending');

  return (
    <Card withBorder>
      <Title order={4} mb="md">
        Pending Verifications {pendingVerificationsCount > 0 && `(${pendingVerificationsCount})`}
      </Title>

      {pendingVerificationsCount === 0 ? (
        <Text c="dimmed">No pending verifications</Text>
      ) : (
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>User</Table.Th>
              <Table.Th>Document</Table.Th>
              <Table.Th>Actions</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {pendingUsers.map(user => (
              <Table.Tr key={user.id}>
                <Table.Td>
                  <Text fw={500}>{user.full_name || user.email}</Text>
                  <Text size="sm" c="dimmed">{user.user_type}</Text>
                </Table.Td>
                <Table.Td>
                  <Button
                    variant="outline"
                    onClick={() => openVerificationModal(user)}
                    loading={documentLoading && selectedUserId === user.id}
                  >
                    View ID Document
                  </Button>
                </Table.Td>
                <Table.Td>
                  <Group>
                    <Button
                      size="xs"
                      color="green"
                      onClick={() => handleUserAction('verify', user.id)}
                      loading={actionLoading === `verify-${user.id}`}
                      leftSection={<IconCheck size={14} />}
                    >
                      Approve
                    </Button>
                    <Button
                      size="xs"
                      color="red"
                      onClick={() => handleUserAction('reject', user.id)}
                      loading={actionLoading === `reject-${user.id}`}
                      leftSection={<IconX size={14} />}
                    >
                      Reject
                    </Button>
                  </Group>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}
    </Card>
  );
};

type VerificationModalProps = {
  opened: boolean;
  onClose: () => void;
  user: UserProfile | null;
  documentUrl: string | null;
  documentLoading: boolean;
  error: string | null;
  onUserAction: (action: UserAction, userId: string) => void;
  actionLoading: string | null;
};

const VerificationModal = ({
  opened,
  onClose,
  user,
  documentUrl,
  documentLoading,
  error,
  onUserAction,
  actionLoading
}: VerificationModalProps) => {
  if (!user) return null;

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={`Verify ${user.full_name || user.email}`}
      size="lg"
    >
      {error && !documentLoading && (
        <Notification color="red" onClose={onClose} mb="md" title="Error Loading Document">
          {error}
        </Notification>
      )}

      <Stack>
        <Card withBorder>
          <Text fw={500}>User Information</Text>
          <Text>Name: {user.full_name || 'Not provided'}</Text>
          <Text>Email: {user.email}</Text>
          <Text>User Type: {user.user_type}</Text>
          <Text>Registered: {new Date(user.created_at).toLocaleDateString()}</Text>
        </Card>

        <Card withBorder>
          <Text fw={500} mb="sm">ID Verification Document</Text>

          {documentLoading ? (
            <Flex justify="center" align="center" h={200}>
              <Loader />
            </Flex>
          ) : documentUrl ? (
            <div style={{
              maxHeight: '500px',
              overflow: 'auto',
              border: '1px solid #ddd',
              borderRadius: 'var(--mantine-radius-md)',
              padding: '1rem',
              backgroundColor: '#f8f9fa'
            }}>
              {documentUrl.match(/\.(pdf)$/i) ? (
                <iframe
                  src={documentUrl}
                  style={{ width: '100%', height: '500px', border: 'none' }}
                  title="Verification Document"
                />
              ) : (
                <Image
                  src={documentUrl}
                  alt="Verification document"
                  radius="md"
                  style={{ maxWidth: '100%' }}
                />
              )}
              <Text size="sm" mt="sm" c="dimmed">
                <a href={documentUrl} target="_blank" rel="noopener noreferrer">
                  Open document in new tab
                </a>
              </Text>
            </div>
          ) : (
            <Text c="red">No verification document available</Text>
          )}
        </Card>

        {user.verification_status === 'pending' && (
          <Group justify="center" mt="md">
            <Button
              color="green"
              onClick={() => onUserAction('verify', user.id)}
              loading={actionLoading === `verify-${user.id}`}
              leftSection={<IconCheck size={16} />}
            >
              Approve Verification
            </Button>
            <Button
              color="red"
              onClick={() => onUserAction('reject', user.id)}
              loading={actionLoading === `reject-${user.id}`}
              leftSection={<IconX size={16} />}
            >
              Reject Verification
            </Button>
          </Group>
        )}
      </Stack>
    </Modal>
  );
};