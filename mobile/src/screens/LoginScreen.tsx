import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { login, signup } from '../api/auth';
import { colors } from '../theme';
import type { RootStackScreenProps } from '../navigation/types';

type Props = RootStackScreenProps<'Login'>;

export default function LoginScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [userName, setUserName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('알림', '이메일과 비밀번호를 입력해주세요.');
      return;
    }
    if (mode === 'signup' && !userName.trim()) {
      Alert.alert('알림', '닉네임을 입력해주세요.');
      return;
    }
    setLoading(true);
    try {
      if (mode === 'login') {
        await login({ email: email.trim(), password });
      } else {
        await signup({ email: email.trim(), password, userName: userName.trim() });
      }
      navigation.replace('Main');
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { message?: string } } })?.response?.data?.message;
      Alert.alert('오류', msg ?? '요청에 실패했어요. 다시 시도해주세요.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 40 }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {/* Brand */}
        <View style={styles.brand}>
          <View style={styles.logoBox}>
            <Text style={styles.logoText}>SR</Text>
          </View>
          <Text style={styles.appName}>
            Shape<Text style={styles.appNameAccent}>Run</Text>
          </Text>
          <Text style={styles.tagline}>지도를 그리듯 뛰고, 여행하듯 발견해요</Text>
        </View>

        {/* Mode toggle */}
        <View style={styles.modeRow}>
          {(['login', 'signup'] as const).map((m) => (
            <TouchableOpacity
              key={m}
              style={[styles.modeBtn, mode === m && styles.modeBtnActive]}
              onPress={() => setMode(m)}
              activeOpacity={0.8}
            >
              <Text style={[styles.modeBtnText, mode === m && styles.modeBtnTextActive]}>
                {m === 'login' ? '로그인' : '회원가입'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Form */}
        <View style={styles.form}>
          {mode === 'signup' && (
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>닉네임</Text>
              <TextInput
                style={styles.input}
                value={userName}
                onChangeText={setUserName}
                placeholder="닉네임을 입력하세요"
                placeholderTextColor={colors.subtext}
                autoCapitalize="none"
              />
            </View>
          )}

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>이메일</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="이메일을 입력하세요"
              placeholderTextColor={colors.subtext}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>비밀번호</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="비밀번호를 입력하세요"
              placeholderTextColor={colors.subtext}
              secureTextEntry
            />
          </View>

          <TouchableOpacity style={[styles.submitBtn, loading && { opacity: 0.7 }]} onPress={handleSubmit} activeOpacity={0.88} disabled={loading}>
            {loading
              ? <ActivityIndicator color={colors.card} />
              : <Text style={styles.submitBtnText}>{mode === 'login' ? '로그인' : '가입하기'}</Text>}
          </TouchableOpacity>

          {mode === 'login' && (
            <TouchableOpacity style={styles.forgotBtn} activeOpacity={0.7}>
              <Text style={styles.forgotText}>비밀번호를 잊으셨나요?</Text>
            </TouchableOpacity>
          )}
        </View>

        <Text style={styles.terms}>
          가입하면 서비스 이용약관 및 개인정보 처리방침에 동의하게 됩니다.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.card },
  scroll: { paddingHorizontal: 24, paddingBottom: 48, gap: 36 },

  brand: { alignItems: 'center', gap: 18 },
  logoBox: {
    width: 80,
    height: 80,
    borderRadius: 26,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { fontSize: 24, fontWeight: '900', color: colors.accent, letterSpacing: -0.5 },
  appName: { fontSize: 36, fontWeight: '900', letterSpacing: -1.2, color: colors.text },
  appNameAccent: { color: colors.accent },
  tagline: { fontSize: 14, color: colors.subtext, textAlign: 'center', lineHeight: 20 },

  modeRow: {
    flexDirection: 'row',
    backgroundColor: colors.mutedCard,
    borderRadius: 18,
    padding: 4,
  },
  modeBtn: { flex: 1, paddingVertical: 12, borderRadius: 14, alignItems: 'center' },
  modeBtnActive: {
    backgroundColor: colors.card,
    shadowColor: colors.shadow,
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  modeBtnText: { fontSize: 15, fontWeight: '600', color: colors.subtext },
  modeBtnTextActive: { color: colors.text, fontWeight: '700' },

  form: { gap: 16 },
  field: { gap: 8 },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: colors.text },
  input: {
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.mutedCard,
    paddingHorizontal: 16,
    fontSize: 15,
    color: colors.text,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  submitBtn: {
    marginTop: 6,
    height: 54,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: { fontSize: 16, fontWeight: '700', color: colors.card },
  forgotBtn: { alignItems: 'center', paddingVertical: 4 },
  forgotText: { fontSize: 13, color: colors.subtext, fontWeight: '500' },

  terms: {
    fontSize: 11,
    color: colors.subtext,
    textAlign: 'center',
    lineHeight: 17,
    marginTop: 4,
  },
});
