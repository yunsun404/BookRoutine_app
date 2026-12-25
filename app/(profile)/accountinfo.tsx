import { useInputColors } from '@/hooks/useInputColors';
import { userApi } from '@/lib/api';
import { useAuthStore } from '@/store/useAuthStore';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

export default function AccountInfoScreen() {
    const router = useRouter();
    const ic = useInputColors();
    const updateUser = useAuthStore((state) => state.updateUser);
    const [original, setOriginal] = useState<{ username: string; email: string } | null>(null);
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [currentPassword, setCurrentPassword] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState(false);

    const loadAccount = async () => {
        setLoading(true);
        setLoadError(false);
        try {
            const me = await userApi.getMe();
            setOriginal({ username: me.username, email: me.email });
            setUsername(me.username);
            setEmail(me.email);
        } catch {
            setLoadError(true);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { void loadAccount(); }, []);

    const saveAccount = async () => {
        if (!original || saving) return;
        const nextUsername = username.trim();
        const nextEmail = email.trim();
        if (!nextUsername || !nextEmail) {
            Alert.alert('입력 확인', '아이디와 이메일을 입력해주세요.');
            return;
        }
        const changedUsername = nextUsername !== original.username;
        const changedEmail = nextEmail !== original.email;
        if (!changedUsername && !changedEmail && !newPassword) {
            Alert.alert('입력 확인', '변경할 계정 정보를 입력해주세요.');
            return;
        }
        if (newPassword !== confirmPassword) {
            Alert.alert('입력 확인', '새 비밀번호가 일치하지 않습니다.');
            return;
        }
        if (!currentPassword) {
            Alert.alert('입력 확인', '현재 비밀번호를 입력해주세요.');
            return;
        }
        try {
            setSaving(true);
            await userApi.updateMe({
                ...(changedUsername ? { username: nextUsername } : {}),
                ...(changedEmail ? { email: nextEmail } : {}),
                ...(newPassword ? { newPassword } : {}),
                currentPassword,
            });
            if (changedUsername) await updateUser({ username: nextUsername });
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
            Alert.alert('저장 완료', '계정 정보가 변경되었습니다.', [
                { text: '확인', onPress: () => router.back() },
            ]);
        } catch (error) {
            Alert.alert('계정 정보 변경 실패', error instanceof Error ? error.message : '다시 시도해주세요.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.header}>
                <Text style={styles.title}>계정 정보 변경</Text>
                <TouchableOpacity style={styles.cancelButton} onPress={() => router.back()}>
                    <Text style={styles.buttonText}>취소</Text>
                </TouchableOpacity>
            </View>
            {loading ? <ActivityIndicator color="#7c5cbf" /> : loadError ? (
                <View style={styles.card}>
                    <Text style={styles.hint}>계정 정보를 불러오지 못했습니다.</Text>
                    <TouchableOpacity style={styles.saveButton} onPress={loadAccount}>
                        <Text style={styles.buttonText}>다시 시도</Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <>
                    <View style={styles.card}>
                        <Text style={styles.label}>아이디</Text>
                        <TextInput style={[styles.input, { color: ic.text }]} value={username} onChangeText={setUsername}
                            placeholder="아이디" placeholderTextColor={ic.placeholder} autoCapitalize="none" autoCorrect={false} />
                        <Text style={styles.label}>이메일</Text>
                        <TextInput style={[styles.input, { color: ic.text }]} value={email} onChangeText={setEmail}
                            placeholder="이메일" placeholderTextColor={ic.placeholder} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
                    </View>
                    <View style={styles.card}>
                        <Text style={styles.label}>새 비밀번호</Text>
                        <TextInput style={[styles.input, { color: ic.text }]} value={newPassword} onChangeText={setNewPassword}
                            placeholder="변경할 때만 입력" placeholderTextColor={ic.placeholder} secureTextEntry autoCapitalize="none" autoCorrect={false} />
                        <Text style={styles.label}>새 비밀번호 확인</Text>
                        <TextInput style={[styles.input, { color: ic.text }]} value={confirmPassword} onChangeText={setConfirmPassword}
                            placeholder="새 비밀번호 다시 입력" placeholderTextColor={ic.placeholder} secureTextEntry autoCapitalize="none" autoCorrect={false} />
                    </View>
                    <View style={styles.card}>
                        <Text style={styles.label}>현재 비밀번호</Text>
                        <Text style={styles.hint}>계정 정보를 변경하려면 현재 비밀번호를 입력해주세요.</Text>
                        <TextInput style={[styles.input, { color: ic.text }]} value={currentPassword} onChangeText={setCurrentPassword}
                            placeholder="현재 비밀번호" placeholderTextColor={ic.placeholder} secureTextEntry autoCapitalize="none" autoCorrect={false} />
                    </View>
                    <TouchableOpacity style={styles.saveButton} onPress={saveAccount} disabled={saving} accessibilityRole="button">
                        {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>변경 저장</Text>}
                    </TouchableOpacity>
                </>
            )}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f5f5f5' },
    content: { padding: 20, paddingBottom: 100 },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
    title: { fontSize: 24, fontWeight: 'bold' },
    card: { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 16, gap: 12 },
    label: { fontSize: 15, fontWeight: 'bold', color: '#555' },
    hint: { fontSize: 14, color: '#555' },
    input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10 },
    cancelButton: { backgroundColor: '#9b7fd4', borderRadius: 20, paddingVertical: 8, paddingHorizontal: 20 },
    saveButton: { backgroundColor: '#7c5cbf', borderRadius: 20, paddingVertical: 12, alignItems: 'center' },
    buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
});
