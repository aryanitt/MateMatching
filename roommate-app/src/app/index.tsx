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
  Switch,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';

export default function HomeScreen() {
  // Config
  const [backendUrl, setBackendUrl] = useState('http://localhost:5000');
  const [showConfig, setShowConfig] = useState(false);
  const [backendStatus, setBackendStatus] = useState<'checking' | 'online' | 'offline'>('checking');

  // Form State
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [budget, setBudget] = useState('');
  const [isVegetarian, setIsVegetarian] = useState(true);
  const [hobbies, setHobbies] = useState('');
  const [latitude, setLatitude] = useState('23.2599');
  const [longitude, setLongitude] = useState('77.4126');
  const [loading, setLoading] = useState(false);

  // Results State
  const [results, setResults] = useState<any[] | null>(null);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);

  // Check backend connectivity
  const checkBackend = async (url: string) => {
    setBackendStatus('checking');
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      
      const response = await fetch(`${url}/api/status`, { signal: controller.signal });
      clearTimeout(timeoutId);
      
      if (response.ok) {
        setBackendStatus('online');
      } else {
        setBackendStatus('offline');
      }
    } catch (e) {
      setBackendStatus('offline');
    }
  };

  useEffect(() => {
    // If running in Android emulator, default to 10.0.2.2
    if (Platform.OS === 'android') {
      setBackendUrl('http://10.0.2.2:5000');
      checkBackend('http://10.0.2.2:5000');
    } else {
      checkBackend(backendUrl);
    }
  }, []);

  const handleSubmit = async () => {
    if (!name.trim()) {
      alertError('Required Field', 'Please enter your name.');
      return;
    }
    if (mobile.length !== 10 || isNaN(Number(mobile))) {
      alertError('Invalid Mobile', 'Mobile number must be a 10-digit number.');
      return;
    }
    if (!budget.trim() || isNaN(Number(budget)) || Number(budget) <= 0) {
      alertError('Invalid Budget', 'Please enter a valid monthly budget.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        Name: name,
        mobile: mobile,
        Budget: budget,
        Is_Vegetarian: isVegetarian ? 'True' : 'False',
        Hobbies: hobbies,
        latitude: latitude,
        longitude: longitude,
      };

      const response = await fetch(`${backendUrl}/api/predict`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Server error occurred');
      }

      const data = await response.json();
      setResults(data.matches || []);
      setSelectedUser(data.user_id);
    } catch (error: any) {
      alertError('Submission Failed', error.message || 'Could not connect to the backend server.');
    } finally {
      setLoading(false);
    }
  };

  const alertError = (title: string, message: string) => {
    if (Platform.OS === 'web') {
      alert(`${title}: ${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const handleContact = (phone: string, roommateName: string) => {
    const message = `Hello ${roommateName}, I saw your profile on Roommate Dekho and our compatibility match was high! Would you like to connect?`;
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

  const handleReset = () => {
    setResults(null);
    setSelectedUser(null);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerEmoji}>🏠</Text>
          <Text style={styles.headerTitle}>Roommate Dekho</Text>
          <Text style={styles.headerSubtitle}>Intelligent Roommate Matching</Text>
        </View>

        {/* Backend Config Status */}
        <View style={styles.statusCard}>
          <View style={styles.statusRow}>
            <View style={styles.statusLabelContainer}>
              <View
                style={[
                  styles.statusIndicator,
                  {
                    backgroundColor:
                      backendStatus === 'online'
                        ? '#10B981'
                        : backendStatus === 'offline'
                        ? '#EF4444'
                        : '#F59E0B',
                  },
                ]}
              />
              <Text style={styles.statusText}>
                Backend: {backendStatus === 'online' ? 'Connected' : backendStatus === 'offline' ? 'Offline' : 'Checking...'}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setShowConfig(!showConfig)}>
              <Text style={styles.configToggleText}>{showConfig ? 'Hide Settings' : 'Settings'}</Text>
            </TouchableOpacity>
          </View>

          {showConfig && (
            <View style={styles.configPanel}>
              <Text style={styles.inputLabel}>Backend Server URL:</Text>
              <View style={styles.configInputRow}>
                <TextInput
                  style={styles.configInput}
                  value={backendUrl}
                  onChangeText={setBackendUrl}
                  placeholder="http://localhost:5000"
                  autoCapitalize="none"
                />
                <TouchableOpacity style={styles.retryButton} onPress={() => checkBackend(backendUrl)}>
                  <Text style={styles.retryButtonText}>Test</Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.configHint}>
                Use http://10.0.2.2:5000 for Android emulator. Use machine IP for physical devices.
              </Text>
            </View>
          )}
        </View>

        {results === null ? (
          /* Profile Registration Form */
          <View style={styles.formContainer}>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>👤 Basic Information</Text>
              
              <Text style={styles.inputLabel}>Full Name</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter your name"
                placeholderTextColor="#94A3B8"
                value={name}
                onChangeText={setName}
              />

              <Text style={styles.inputLabel}>Mobile Number</Text>
              <TextInput
                style={styles.input}
                placeholder="10-digit mobile number"
                placeholderTextColor="#94A3B8"
                keyboardType="phone-pad"
                maxLength={10}
                value={mobile}
                onChangeText={setMobile}
              />
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>🥗 Preferences & Financials</Text>

              <View style={styles.switchRow}>
                <View>
                  <Text style={styles.inputLabel}>Vegetarian Diet</Text>
                  <Text style={styles.switchDesc}>Turn off if you eat non-veg</Text>
                </View>
                <Switch
                  value={isVegetarian}
                  onValueChange={setIsVegetarian}
                  trackColor={{ false: '#CBD5E1', true: '#C7D2FE' }}
                  thumbColor={isVegetarian ? '#4F46E5' : '#64748B'}
                />
              </View>

              <Text style={styles.inputLabel}>Monthly Rent Budget (₹)</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 8000"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                value={budget}
                onChangeText={setBudget}
              />
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>📍 Location & Interests</Text>

              <Text style={styles.inputLabel}>Hobbies (Comma separated)</Text>
              <TextInput
                style={styles.input}
                placeholder="Coding, Cricket, Reading, Gym"
                placeholderTextColor="#94A3B8"
                value={hobbies}
                onChangeText={setHobbies}
              />

              <Text style={styles.inputLabel}>Bhopal Coordinate Pins</Text>
              <View style={styles.coordsRow}>
                <View style={styles.coordCol}>
                  <Text style={styles.coordLabel}>Latitude</Text>
                  <TextInput
                    style={styles.coordInput}
                    keyboardType="numeric"
                    value={latitude}
                    onChangeText={setLatitude}
                  />
                </View>
                <View style={styles.coordCol}>
                  <Text style={styles.coordLabel}>Longitude</Text>
                  <TextInput
                    style={styles.coordInput}
                    keyboardType="numeric"
                    value={longitude}
                    onChangeText={setLongitude}
                  />
                </View>
              </View>
              <Text style={styles.configHint}>
                Default values point to Bhopal Center (23.2599, 77.4126).
              </Text>
            </View>

            <TouchableOpacity style={styles.submitButton} onPress={handleSubmit} disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.submitButtonText}>Find Matching Roommates 🎯</Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          /* Compatibility Matches Output List */
          <View style={styles.resultsContainer}>
            <View style={styles.resultsHeaderRow}>
              <Text style={styles.resultsTitle}>Compatible Matches</Text>
              <TouchableOpacity style={styles.backButton} onPress={handleReset}>
                <Text style={styles.backButtonText}>Edit Profile</Text>
              </TouchableOpacity>
            </View>

            {results.length === 0 ? (
              <View style={styles.noMatchesCard}>
                <Text style={styles.noMatchesEmoji}>🔍</Text>
                <Text style={styles.noMatchesText}>No compatible roommates found in your area.</Text>
                <Text style={styles.noMatchesSub}>Try expanding your budget or tweaking coordinates.</Text>
              </View>
            ) : (
              results.map((item, index) => (
                <View key={index} style={styles.matchCard}>
                  {/* Card Header */}
                  <View style={styles.matchHeader}>
                    <View style={styles.avatarCircle}>
                      <Text style={styles.avatarText}>{item.Name.charAt(0)}</Text>
                    </View>
                    <View style={styles.matchMeta}>
                      <Text style={styles.matchName}>{item.Name}</Text>
                      <Text style={styles.matchDistance}>📍 {item.Distance.toFixed(2)} km away ({item.location})</Text>
                    </View>
                    <View style={styles.matchPercentCircle}>
                      <Text style={styles.matchPercentText}>{item.Matching}</Text>
                    </View>
                  </View>

                  {/* Roommate Details */}
                  <View style={styles.detailsGrid}>
                    <View style={styles.detailsBadge}>
                      <Text style={styles.badgeLabel}>Budget</Text>
                      <Text style={styles.badgeVal}>₹{item.Budget}/mo</Text>
                    </View>
                    <View style={styles.detailsBadge}>
                      <Text style={styles.badgeLabel}>Diet</Text>
                      <Text style={styles.badgeVal}>{item.Is_Vegetarian}</Text>
                    </View>
                  </View>

                  {/* Compatibility Details */}
                  <View style={styles.breakdownContainer}>
                    <Text style={styles.breakdownTitle}>Compatibility Details:</Text>
                    <Text style={styles.breakdownItem}>💰 Budget Match: {item.budget_match}</Text>
                    <Text style={styles.breakdownItem}>🥗 Diet Preference Match: {item.diet_match}</Text>
                    <Text style={styles.breakdownItem}>🎨 Hobbies Overlap: {item.hobby_match}</Text>
                    <Text style={styles.breakdownItem}>🏃 Proximity Match: {item.distance_match}</Text>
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

                  {/* Action Button */}
                  <TouchableOpacity
                    style={styles.contactButton}
                    onPress={() => handleContact(item.mobile.toString(), item.Name)}
                  >
                    <Text style={styles.contactButtonText}>💬 Connect via WhatsApp / Call</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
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
    alignItems: 'center',
    marginBottom: Spacing.five,
  },
  headerEmoji: {
    fontSize: 48,
    marginBottom: Spacing.two,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: Spacing.one,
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
  statusLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: Spacing.two,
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
    marginTop: Spacing.three,
    paddingTop: Spacing.three,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  configInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.one,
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
  configHint: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: Spacing.one,
  },
  formContainer: {
    gap: Spacing.four,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: Spacing.four,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: Spacing.three,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
    marginBottom: Spacing.one,
    marginTop: Spacing.two,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    fontSize: 14,
    color: '#0F172A',
    marginBottom: Spacing.two,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.two,
  },
  switchDesc: {
    fontSize: 11,
    color: '#94A3B8',
  },
  coordsRow: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  coordCol: {
    flex: 1,
  },
  coordLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 4,
  },
  coordInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.two,
    fontSize: 13,
    color: '#0F172A',
    textAlign: 'center',
  },
  submitButton: {
    backgroundColor: '#4F46E5',
    borderRadius: 14,
    paddingVertical: Spacing.four,
    alignItems: 'center',
    marginTop: Spacing.two,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 3,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
  resultsContainer: {
    gap: Spacing.four,
  },
  resultsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.two,
  },
  resultsTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  backButton: {
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  backButtonText: {
    color: '#475569',
    fontWeight: '600',
    fontSize: 13,
  },
  noMatchesCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: Spacing.six,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  noMatchesEmoji: {
    fontSize: 48,
    marginBottom: Spacing.three,
  },
  noMatchesText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#334155',
    textAlign: 'center',
  },
  noMatchesSub: {
    fontSize: 13,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: Spacing.one,
  },
  matchCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: Spacing.four,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  matchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.three,
  },
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EEF2F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.three,
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#4F46E5',
  },
  matchMeta: {
    flex: 1,
  },
  matchName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  matchDistance: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  matchPercentCircle: {
    backgroundColor: '#EEF2F6',
    borderWidth: 2,
    borderColor: '#4F46E5',
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchPercentText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#4F46E5',
  },
  detailsGrid: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginBottom: Spacing.three,
  },
  detailsBadge: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: Spacing.two,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  badgeLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#94A3B8',
    textTransform: 'uppercase',
  },
  badgeVal: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginTop: 2,
  },
  breakdownContainer: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: Spacing.three,
    marginBottom: Spacing.three,
  },
  breakdownTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    marginBottom: Spacing.one,
  },
  breakdownItem: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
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
    fontSize: 11,
    color: '#475569',
    fontWeight: '500',
  },
  contactButton: {
    backgroundColor: '#10B981',
    borderRadius: 12,
    paddingVertical: Spacing.three,
    alignItems: 'center',
  },
  contactButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
