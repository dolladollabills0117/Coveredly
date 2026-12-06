import { RoleTabs } from '../../components/TabsLayout';
import { useI18n } from '../../i18n';

export default function PolicyholderLayout() {
  const { t } = useI18n();
  return <RoleTabs role="policyholder" tabs={[
    { name: 'index', title: t('tab.home'), icon: 'home-outline' },
    { name: 'agent', title: t('tab.agent'), icon: 'person-outline' },
    { name: 'profile', title: t('tab.profile'), icon: 'settings-outline' },
  ]} />;
}
