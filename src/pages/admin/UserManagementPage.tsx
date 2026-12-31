import { useCallback, useEffect, useMemo, useState } from 'react';
import { Users } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import { adminUpdateUserAccess, listAllUsers } from '../../services/userService';
import { getSafeErrorMessage } from '../../lib/firestoreErrors';
import { formatDate } from '../../utils/formatters';
import { Card } from '../../components/ui/Card';
import { FilterBar } from '../../components/ui/FilterBar';
import { Select } from '../../components/ui/Select';
import { Table, TBody, TD, TH, THead, TR } from '../../components/ui/Table';
import { LoadingRows } from '../../components/ui/LoadingState';
import { EmptyState } from '../../components/ui/EmptyState';
import { Button } from '../../components/ui/Button';
import type { UserProfile, UserRole, UserStatus } from '../../types';

export function UserManagementPage() {
  const { user: currentUser } = useAuth();
  const { notify } = useNotifications();

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [savingUid, setSavingUid] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listAllUsers(100);
      setUsers(data);
    } catch (err) {
      setError(getSafeErrorMessage(err, 'Unable to load users.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return users.filter((u) => {
      const matchesSearch =
        !term ||
        u.name.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term);
      const matchesRole = roleFilter === 'all' || u.role === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const handleUpdate = async (target: UserProfile, role: UserRole, status: UserStatus) => {
    if (!currentUser) return;
    if (target.uid === currentUser.uid && (role !== 'admin' || status !== 'active')) {
      notify('warning', 'Action blocked', 'You cannot change your own active access.');
      return;
    }

    setSavingUid(target.uid);
    try {
      await adminUpdateUserAccess({
        adminUid: currentUser.uid,
        targetUid: target.uid,
        role,
        status,
      });
      notify('success', 'User updated');
      await loadUsers();
    } catch (err) {
      notify('error', 'Update failed', getSafeErrorMessage(err));
    } finally {
      setSavingUid(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Manage Users</h1>
        <p className="mt-1 text-sm text-slate-400">
          Review registered accounts and adjust roles or status.
        </p>
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by name or email..."
      >
        <div className="w-36">
          <Select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All roles' },
              { value: 'user', label: 'Users' },
              { value: 'admin', label: 'Admins' },
            ]}
          />
        </div>
      </FilterBar>

      {error && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      <Card>
        {loading ? (
          <LoadingRows count={5} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No users found"
            description="Try adjusting your search or role filter."
          />
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>User</TH>
                <TH>Role</TH>
                <TH>Status</TH>
                <TH>Joined</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {filtered.map((target) => {
                const isSelf = target.uid === currentUser?.uid;
                const isBusy = savingUid === target.uid;
                return (
                  <TR key={target.uid}>
                    <TD>
                      <p className="font-medium text-white">{target.name}</p>
                      <p className="text-xs text-slate-400">{target.email}</p>
                    </TD>
                    <TD className="text-xs capitalize text-slate-200">{target.role}</TD>
                    <TD>
                      <span
                        className={`text-xs font-medium capitalize ${
                          target.status === 'active' ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {target.status}
                      </span>
                    </TD>
                    <TD className="text-xs text-slate-400 tabular-nums whitespace-nowrap">
                      {formatDate(target.createdAt)}
                    </TD>
                    <TD className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={isSelf || isBusy}
                          loading={isBusy}
                          onClick={() =>
                            void handleUpdate(
                              target,
                              target.role === 'admin' ? 'user' : 'admin',
                              target.status
                            )
                          }
                        >
                          {target.role === 'admin' ? 'Make User' : 'Make Admin'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={isSelf || isBusy}
                          onClick={() =>
                            void handleUpdate(
                              target,
                              target.role,
                              target.status === 'active' ? 'suspended' : 'active'
                            )
                          }
                        >
                          {target.status === 'active' ? 'Suspend' : 'Activate'}
                        </Button>
                      </div>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
