import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Linking,
  Platform,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';

export default function ExploreScreen() {
  const [backendUrl, setBackendUrl] = useState('http://localhost:5000');
  const [showConfig, setShowConfig] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<any[]>([]);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [dietFilter, setDietFilter] = useState<'All' | 'Veg' | 'Non-Veg'>('All');

  const fetchUsers = async (url: string) => {
    setLoading(true);
    try {
      const response = await fetch(`${url}/api/users`);
      if (!response.ok) {
        throw new Error('Failed to retrieve profiles');
      }
      const data = await response.json();
      setUsers(data || []);
      setFilteredUsers(data || []);
    } catch (e: any) {
      console.log('Error fetching users:', e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const response = await fetch(`${backendUrl}/api/users`);
      if (response.ok) {
        const data = await response.json();
        setUsers(data || []);
      }
    } catch (e) {
      console.log(e);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let initialUrl = 'http://localhost:5000';
    if (Platform.OS === 'android') {
      initialUrl = 'http://10.0.2.2:5000';
    }
    setBackendUrl(initialUrl);
    fetchUsers(initialUrl);
  }, []);

  // Filter application logic
  useEffect(() => {
    let result = users;

    // Search Query (Name or Hobbies)
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (u) =>
          u.Name.toLowerCase().includes(query) ||
          (u.Hobbies && u.Hobbies.toLowerCase().includes(query))
      );
    }

    // Budget Filter
    if (maxBudget.trim() && !isNaN(Number(maxBudget))) {
      const maxVal = Number(maxBudget);
      result = result.filter((u) => u.Budget <= maxVal);
    }

    // Diet Filter
    if (dietFilter !== 'All') {
      const vegTarget = dietFilter === 'Veg' ? 'true' : 'false';
      result = result.filter(
        (u) =>
          u.Is_Vegetarian &&
          u.Is_Vegetarian.toString().toLowerCase() === vegTarget
      );
    }

    setFilteredUsers(result);
  }, [searchQuery, maxBudget, dietFilter, users]);

  const handleContact = (phone: string, roommateName: string) => {
    const message = `Hello ${roommateName}, I saw your profile on Roommate Dekho's Explore list! Are you still looking for a roommate?`;
    const whatsappUrl = `whatsapp://send?phone=91${phone}&text=${encodeURIComponent(message)}`;
    const telUrl = `tel:${phone}`;

    Linking.canOpenURL(whatsappUrl)
      .then((supported) => {
        if (supported) {
          Linking.openURL(whatsappUrl);
        } else {
          Linking.openURL(telUrl);
        }
      })
      .catch(() => {
        Linking.openURL(telUrl);
      });
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setMaxBudget('');
    setDietFilter('All');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} color="#4F46E5" />}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Explore Roommates</Text>
          <Text style={styles.headerSubtitle}>Browse and search all registered profiles</Text>
        </View>

        {/* Backend configuration and refresh bar */}
        <View style={styles.statusCard}>
          <View style={styles.statusRow}>
            <Text style={styles.statusText}>Found {filteredUsers.length} profile(s)</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity onPress={() => fetchUsers(backendUrl)}>
                <Text style={styles.configToggleText}>Reload</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowConfig(!showConfig)}>
                <Text style={styles.configToggleText}>{showConfig ? 'Hide URL' : 'Backend URL'}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {showConfig && (
            <View style={styles.configPanel}>
              <View style={styles.configInputRow}>
                <TextInput
                  style={styles.configInput}
                  value={backendUrl}
                  onChangeText={setBackendUrl}
                  placeholder="http://localhost:5000"
                  autoCapitalize="none"
                />
                <TouchableOpacity style={styles.retryButton} onPress={() => fetchUsers(backendUrl)}>
                  <Text style={styles.retryButtonText}>Go</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* Filters Card */}
        <View style={styles.filtersCard}>
          <Text style={styles.filterTitle}>🔍 Search & Filters</Text>

          <TextInput
            style={styles.filterInput}
            placeholder="Search by name or hobby..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />

          <View style={styles.filterRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.filterLabel}>Max Budget (₹)</Text>
              <TextInput
                style={[styles.filterInput, { marginBottom: 0 }]}
                placeholder="e.g. 10000"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                value={maxBudget}
                onChangeText={setMaxBudget}
              />
            </View>

            <View style={{ width: 120 }}>
              <Text style={styles.filterLabel}>Diet</Text>
              <View style={styles.dietSelector}>
                {(['All', 'Veg', 'Non-Veg'] as const).map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={[styles.dietOpt, dietFilter === opt && styles.dietOptActive]}
                    onPress={() => setDietFilter(opt)}
                  >
                    <Text style={[styles.dietOptText, dietFilter === opt && styles.dietOptTextActive]}>
                      {opt === 'Non-Veg' ? 'Non' : opt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>

          {(searchQuery || maxBudget || dietFilter !== 'All') && (
            <TouchableOpacity style={styles.resetFiltersBtn} onPress={handleResetFilters}>
              <Text style={styles.resetFiltersText}>Clear All Filters</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* List of profiles */}
        {loading ? (
          <ActivityIndicator size="large" color="#4F46E5" style={{ marginTop: 40 }} />
        ) : filteredUsers.length === 0 ? (
          <View style={styles.noUsersCard}>
            <Text style={styles.noUsersEmoji}>📭</Text>
            <Text style={styles.noUsersText}>No roommate profiles match your criteria.</Text>
            <Text style={styles.noUsersSub}>Try clearing filters or check if your backend is online.</Text>
          </View>
        ) : (
          <View style={styles.listContainer}>
            {filteredUsers.map((item, index) => (
              <View key={index} style={styles.userCard}>
                {/* Profile header */}
                <View style={styles.userHeader}>
                  <View style={styles.avatarCircle}>
                    <Text style={styles.avatarText}>{item.Name.charAt(0)}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.userName}>{item.Name}</Text>
                    <Text style={styles.userLocation}>📍 Coordinates: {item.location ? item.location.join(', ') : 'N/A'}</Text>
                  </View>
                </View>

                {/* Profile stats */}
                <View style={styles.statsGrid}>
                  <View style={styles.statBadge}>
                    <Text style={styles.statLabel}>Rent Budget</Text>
                    <Text style={styles.statValue}>₹{item.Budget}/mo</Text>
                  </View>
                  <View style={styles.statBadge}>
                    <Text style={styles.statLabel}>Dietary Preference</Text>
                    <Text style={styles.statValue}>
                      {item.Is_Vegetarian && item.Is_Vegetarian.toString().toLowerCase() === 'true'
                        ? 'Vegetarian 🥗'
                        : 'Non-Veg 🍗'}
                    </Text>
                  </View>
                </View>

                {/* Hobbies list */}
                {item.Hobbies ? (
                  <View style={styles.tagsContainer}>
                    {item.Hobbies.split(',').map((tag: string, tIdx: number) => (
                      <View key={tIdx} style={styles.tag}>
                        <Text style={styles.tagText}>{tag.trim()}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                {/* Contact CTA */}
                <TouchableOpacity
                  style={styles.contactButton}
                  onPress={() => handleContact(item.mobile.toString(), item.Name)}
                >
                  <Text style={styles.contactButtonText}>📞 Get in Touch (WhatsApp/Call)</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
        <View style={{ height: Spacing.six }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContainer: {
    paddingHorizontal: Spacing.four,
    paddingTop: Platform.OS === 'web' ? Spacing.six + Spacing.four : Spacing.four,
    paddingBottom: BottomTabInset + Spacing.four,
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    width: '100%',
  },
  header: {
    marginBottom: Spacing.four,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  statusCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: Spacing.three,
    marginBottom: Spacing.four,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  configToggleText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#4F46E5',
  },
  configPanel: {
    marginTop: Spacing.two,
  },
  configInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  configInput: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 13,
    color: '#0F172A',
  },
  retryButton: {
    backgroundColor: '#4F46E5',
    borderRadius: 8,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.two,
    marginLeft: Spacing.two,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 13,
  },
  filtersCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: Spacing.four,
    marginBottom: Spacing.four,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: Spacing.three,
  },
  filterLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 4,
  },
  filterInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 13,
    color: '#0F172A',
    marginBottom: Spacing.three,
  },
  filterRow: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  dietSelector: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    overflow: 'hidden',
    height: 36,
  },
  dietOpt: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  dietOptActive: {
    backgroundColor: '#4F46E5',
  },
  dietOptText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
  },
  dietOptTextActive: {
    color: '#FFFFFF',
  },
  resetFiltersBtn: {
    marginTop: Spacing.three,
    alignItems: 'center',
    paddingVertical: Spacing.two,
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
  },
  resetFiltersText: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '600',
  },
  noUsersCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: Spacing.six,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  noUsersEmoji: {
    fontSize: 48,
    marginBottom: Spacing.three,
  },
  noUsersText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#334155',
    textAlign: 'center',
  },
  noUsersSub: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: Spacing.one,
  },
  listContainer: {
    gap: Spacing.four,
  },
  userCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: Spacing.four,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  userHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EEF2F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.three,
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#4F46E5',
  },
  userName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  userLocation: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginBottom: Spacing.three,
  },
  statBadge: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: Spacing.two,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: '#94A3B8',
    textTransform: 'uppercase',
  },
  statValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginTop: 1,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
    marginBottom: Spacing.four,
  },
  tag: {
    backgroundColor: '#EEF2F6',
    borderRadius: 6,
    paddingHorizontal: Spacing.two,
    paddingVertical: 4,
  },
  tagText: {
    fontSize: 10,
    color: '#475569',
    fontWeight: '500',
  },
  contactButton: {
    backgroundColor: '#4F46E5',
    borderRadius: 10,
    paddingVertical: Spacing.two,
    alignItems: 'center',
  },
  contactButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
});
