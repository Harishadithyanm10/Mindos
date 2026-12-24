import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { ScreenHeader } from '@/components/layout/ScreenHeader';
import { AppCard } from '@/components/ui/AppCard';
import { AppText } from '@/components/ui/AppText';
import { useThemeColors } from '@/theme/useThemeColors';

const topics = [
  {
    question: 'How do I add a task or habit?',
    answer:
      'Use the add button on the Tasks or Habits screen. Give it a title, then set a priority, due date or schedule if you want one.',
  },
  {
    question: 'What does Today’s progress show?',
    answer:
      'It compares the tasks due today that you have completed with the total due today.',
  },
  {
    question: 'How does the focus timer work?',
    answer:
      'Start a session from Home or the Focus room. You can pause, resume or reset it. Completed focus sessions count toward your Insights. Change the default length in Settings › Focus.',
  },
  {
    question: 'How do I turn reminders on?',
    answer:
      'Open Settings › Notifications, switch on a category, and allow notifications when your device asks. Task, habit and calendar reminders also need a reminder time set on the item.',
  },
  {
    question: 'Where do the Insights numbers come from?',
    answer:
      'From the tasks you completed, focus sessions you finished and habit check-ins in the last 7 days. Nothing is estimated.',
  },
];

export default function HelpSettingsScreen() {
  const { colors } = useThemeColors();
  const [open, setOpen] = useState<number | null>(0);

  return (
    <ScreenContainer edges={['top', 'right', 'bottom', 'left']}>
      <ScreenHeader title="Help" subtitle="Quick answers" showBack />
      <AppCard padding="none" className="overflow-hidden">
        {topics.map((topic, index) => {
          const expanded = open === index;
          return (
            <View
              key={topic.question}
              style={{
                borderBottomWidth: index < topics.length - 1 ? 1 : 0,
                borderBottomColor: colors.border,
              }}
            >
              <Pressable
                onPress={() => setOpen(expanded ? null : index)}
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                className="min-h-14 flex-row items-center gap-3 px-4 py-3"
              >
                <AppText className="min-w-0 flex-1 text-[15px] font-semibold">
                  {topic.question}
                </AppText>
                {expanded ? (
                  <ChevronUp size={18} color={colors.muted} />
                ) : (
                  <ChevronDown size={18} color={colors.muted} />
                )}
              </Pressable>
              {expanded ? (
                <AppText tone="secondary" className="px-4 pb-4 text-sm leading-5">
                  {topic.answer}
                </AppText>
              ) : null}
            </View>
          );
        })}
      </AppCard>
    </ScreenContainer>
  );
}
