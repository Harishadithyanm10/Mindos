import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import {
  applicationStatuses,
  type ApplicationStatus,
  type JobApplication,
  type JobApplicationInput,
} from '@/features/career/types/application.types';
import { useApplicationStore } from '@/stores/applicationStore';
import { useThemeColors } from '@/theme/useThemeColors';
import { AppText } from '@/components/ui/AppText';
import { getLocalDateKey } from '@/utils/dates';

interface ApplicationEditorModalProps {
  visible: boolean;
  application?: JobApplication;
  onClose: () => void;
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  keyboardType,
  maxLength,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  keyboardType?: 'default' | 'numeric' | 'url';
  maxLength?: number;
}) {
  const { colors } = useThemeColors();
  return (
    <View className="mt-4">
      <AppText
        tone="muted"
        className="mb-2 text-xs font-semibold"
      >
        {label}
      </AppText>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder ?? label}
        placeholderTextColor={colors.muted}
        multiline={multiline}
        keyboardType={keyboardType}
        maxLength={maxLength}
        textAlignVertical={multiline ? 'top' : 'center'}
        accessibilityLabel={label}
        style={{
          color: colors.text,
          backgroundColor: colors.background,
          borderColor: colors.border,
          minHeight: multiline ? 90 : 48,
        }}
        className={`rounded-xl border px-4 ${multiline ? 'py-3 text-sm leading-5' : 'text-sm'}`}
      />
    </View>
  );
}

export function ApplicationEditorModal({
  visible,
  application,
  onClose,
}: ApplicationEditorModalProps) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      {visible ? (
        <ApplicationEditorForm
          key={`${application?.id ?? 'new'}-${visible}`}
          application={application}
          onClose={onClose}
          bottomInset={insets.bottom}
        />
      ) : null}
    </Modal>
  );
}

function ApplicationEditorForm({
  application,
  onClose,
  bottomInset,
}: Omit<ApplicationEditorModalProps, 'visible'> & { bottomInset: number }) {
  const { colors } = useThemeColors();
  const addApplication = useApplicationStore((state) => state.addApplication);
  const updateApplication = useApplicationStore(
    (state) => state.updateApplication,
  );
  const isCreating = useApplicationStore((state) => state.isCreating);
  const pendingIds = useApplicationStore((state) => state.pendingApplicationIds);
  const storeError = useApplicationStore((state) => state.error);
  const clearError = useApplicationStore((state) => state.clearError);
  const submitting = useRef(false);
  const [company, setCompany] = useState(application?.company ?? '');
  const [jobTitle, setJobTitle] = useState(application?.jobTitle ?? '');
  const [country, setCountry] = useState(application?.country ?? '');
  const [city, setCity] = useState(application?.city ?? '');
  const [employmentType, setEmploymentType] = useState(
    application?.employmentType ?? '',
  );
  const [jobUrl, setJobUrl] = useState(application?.jobUrl ?? '');
  const [companyUrl, setCompanyUrl] = useState(application?.companyUrl ?? '');
  const [salary, setSalary] = useState(
    application?.salary === null || application?.salary === undefined
      ? ''
      : String(application.salary),
  );
  const [currency, setCurrency] = useState(application?.currency ?? '');
  const [status, setStatus] = useState<ApplicationStatus>(
    application?.status ?? 'Interested',
  );
  const [applicationDate, setApplicationDate] = useState(
    application?.applicationDate ?? '',
  );
  const [deadline, setDeadline] = useState(application?.deadline ?? '');
  const [interviewDate, setInterviewDate] = useState(
    application?.interviewDate ?? '',
  );
  const [notes, setNotes] = useState(application?.notes ?? '');
  const [resumeReference, setResumeReference] = useState(
    application?.resumeReference ?? '',
  );
  const [formError, setFormError] = useState<string | null>(null);
  const isSaving = application
    ? pendingIds.includes(application.id)
    : isCreating;

  const handleSave = async () => {
    if (submitting.current || isSaving) return;
    clearError();
    const trimmedCompany = company.trim();
    const trimmedJobTitle = jobTitle.trim();
    const trimmedCountry = country.trim();
    if (!trimmedCompany || !trimmedJobTitle || !trimmedCountry) {
      setFormError('Company, role, and country are required.');
      return;
    }
    if (salary && (!Number.isFinite(Number(salary)) || Number(salary) < 0)) {
      setFormError('Enter a valid non-negative salary amount.');
      return;
    }

    const input: JobApplicationInput = {
      company: trimmedCompany,
      jobTitle: trimmedJobTitle,
      country: trimmedCountry,
      city: city.trim(),
      employmentType: employmentType.trim(),
      jobUrl: jobUrl.trim() || null,
      companyUrl: companyUrl.trim() || null,
      salary: salary.trim() ? Number(salary) : null,
      currency: currency.trim().toUpperCase() || null,
      status,
      applicationDate: applicationDate.trim() || null,
      deadline: deadline.trim() || null,
      interviewDate: interviewDate.trim() || null,
      notes: notes.trim(),
      resumeReference: resumeReference.trim() || null,
    };

    submitting.current = true;
    setFormError(null);
    try {
      const saved = application
        ? await updateApplication(application.id, input)
        : await addApplication(input);
      if (saved) onClose();
    } finally {
      submitting.current = false;
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 justify-end"
      style={{ backgroundColor: colors.overlay }}
    >
      <Pressable
        onPress={onClose}
        accessibilityLabel="Dismiss application editor"
        style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}
      />
      <SafeAreaView
        edges={['bottom']}
        className="overflow-hidden rounded-t-xl"
        style={{
          maxHeight: '96%',
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: 1,
          paddingBottom: Math.max(bottomInset, 12),
        }}
      >
        <View className="flex-row items-center justify-between px-5 pb-3 pt-5">
          <View>
            <AppText className="mt-1 text-xl font-semibold">
              {application ? 'Edit application' : 'New application'}
            </AppText>
          </View>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close application editor"
            className="h-10 w-10 items-center justify-center rounded-full"
            style={{ backgroundColor: colors.surfaceSecondary }}
          >
            <X color={colors.textSecondary} size={17} />
          </Pressable>
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 20 }}
        >
          <Field
            label="Company *"
            value={company}
            onChangeText={setCompany}
            maxLength={120}
          />
          <Field
            label="Role *"
            value={jobTitle}
            onChangeText={setJobTitle}
            maxLength={160}
          />
          <View className="flex-row gap-3">
            <View className="min-w-0 flex-1">
              <Field
                label="Country *"
                value={country}
                onChangeText={setCountry}
                maxLength={100}
              />
            </View>
            <View className="min-w-0 flex-1">
              <Field
                label="City"
                value={city}
                onChangeText={setCity}
                maxLength={100}
              />
            </View>
          </View>
          <Field
            label="Employment type"
            value={employmentType}
            onChangeText={setEmploymentType}
            placeholder="Full-time, contract…"
            maxLength={60}
          />

          <View className="mt-4">
            <AppText
              tone="muted"
              className="mb-2 text-xs font-semibold"
            >
              Status
            </AppText>
            <View className="flex-row flex-wrap gap-2">
              {applicationStatuses.map((value) => {
                const selected = status === value;
                return (
                  <Pressable
                    key={value}
                    onPress={() => setStatus(value)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    className="rounded-full border px-3 py-2"
                    style={{
                      backgroundColor: selected
                        ? colors.accentSoft
                        : 'transparent',
                      borderColor: selected ? colors.primary : colors.border,
                    }}
                  >
                    <AppText
                      tone={selected ? 'primary' : 'muted'}
                      className="text-xs font-semibold"
                    >
                      {value}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View className="flex-row gap-3">
            <View className="min-w-0 flex-1">
              <Field
                label="Salary"
                value={salary}
                onChangeText={setSalary}
                keyboardType="numeric"
                placeholder="Optional"
              />
            </View>
            <View className="min-w-0 flex-1">
              <Field
                label="Currency"
                value={currency}
                onChangeText={setCurrency}
                placeholder="USD"
                maxLength={3}
              />
            </View>
          </View>

          <View className="flex-row gap-3">
            <View className="min-w-0 flex-1">
              <Field
                label="Applied on"
                value={applicationDate}
                onChangeText={setApplicationDate}
                placeholder={getLocalDateKey(new Date())}
                maxLength={10}
              />
            </View>
            <View className="min-w-0 flex-1">
              <Field
                label="Deadline"
                value={deadline}
                onChangeText={setDeadline}
                placeholder="YYYY-MM-DD"
                maxLength={10}
              />
            </View>
          </View>
          <Field
            label="Interview date"
            value={interviewDate}
            onChangeText={setInterviewDate}
            placeholder="YYYY-MM-DD"
            maxLength={10}
          />
          <Field
            label="Job application URL"
            value={jobUrl}
            onChangeText={setJobUrl}
            keyboardType="url"
            placeholder="https://…"
          />
          <Field
            label="Company website"
            value={companyUrl}
            onChangeText={setCompanyUrl}
            keyboardType="url"
            placeholder="https://…"
          />
          <Field
            label="Resume reference"
            value={resumeReference}
            onChangeText={setResumeReference}
            placeholder="Drive link or document reference"
          />
          <Field
            label="Notes and interview notes"
            value={notes}
            onChangeText={setNotes}
            multiline
            maxLength={10000}
            placeholder="Role details, contacts, interview takeaways…"
          />

          {formError || storeError ? (
            <AppText
              tone="danger"
              accessibilityRole="alert"
              className="mt-3 text-xs leading-5"
            >
              {formError ?? storeError}
            </AppText>
          ) : null}
          <Pressable
            onPress={() => void handleSave()}
            disabled={isSaving}
            accessibilityRole="button"
            className="mt-5 h-12 flex-row items-center justify-center gap-2 rounded-lg"
            style={{ backgroundColor: colors.primary, opacity: isSaving ? 0.7 : 1 }}
          >
            {isSaving ? (
              <ActivityIndicator color={colors.onPrimary} size="small" />
            ) : null}
            <AppText tone="inverse" className="font-semibold">
              {application ? 'Save changes' : 'Add application'}
            </AppText>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}
