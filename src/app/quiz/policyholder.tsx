import { router } from 'expo-router';
import { Quiz } from '../../components/Quiz';
import { useAuth } from '../../lib/auth';
import { api } from '../../lib/backend';
import { POLICYHOLDER_QUIZ } from '../../config/quizzes';
import { useI18n } from '../../i18n';

export default function PolicyholderQuiz() {
  const { user, refresh } = useAuth();
  const { t, lang } = useI18n();
  return (
    <Quiz
      eyebrow={t('quiz.eyebrow')}
      questions={POLICYHOLDER_QUIZ}
      showLanguageSwitch
      gate={(qid, a) => qid === 'state' && a.state === 'Another state'
        ? { title: t('quiz.gateTitle'), body: t('quiz.gateBody') }
        : null}
      onDone={async (a) => {
        await api.savePolicyholderQuiz({
          fullName: user?.fullName ?? '', phone: (a.phone as string) || undefined, zip: (a.zip as string) || undefined,
          state: a.state as string, county: a.county as string, coverage: a.coverage as string[], language: a.language as string,
          contactMethod: a.contactMethod as string, explainStyle: a.explainStyle as string, decisionStyle: a.decisionStyle as string,
          timing: a.timing as string, mattersMost: a.mattersMost as string, appLanguage: lang,
        });
        await refresh();
        router.replace('/policyholder');
      }}
    />
  );
}
