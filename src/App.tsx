import React from 'react';
import { AppLoader } from './components/AppLoader';
import { CategoryFilters } from './components/CategoryFilters';
import { CostSummaryCard } from './components/CostSummaryCard';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { FloatingAddButton } from './components/FloatingAddButton';
import { FxRatesModal } from './components/FxRatesModal';
import { Header } from './components/Header';
import { SettingsModal } from './components/SettingsModal';
import { SubscriptionList } from './components/SubscriptionList';
import { SubscriptionModal } from './components/SubscriptionModal';
import { ToastBanner } from './components/ToastBanner';
import { useBillerController } from './hooks/useBillerController';

export const App: React.FC = () => {
  const biller = useBillerController();

  return (
    <div className="min-h-screen antialiased selection:bg-iosBlue/20">
      <AppLoader message={biller.loaderText} />

      <Header
        subtitle={biller.headerSubtitle}
        isDark={biller.isDark}
        googleUser={biller.googleUser}
        onOpenFx={() => biller.setActiveModal('fx')}
        onToggleTheme={biller.toggleTheme}
        onOpenSettings={() => biller.setActiveModal('settings')}
      />

      <main className="max-w-2xl mx-auto px-4 sm:px-5 pt-4 space-y-5">
        <CostSummaryCard
          rollup={biller.rollup}
          converter={biller.converter}
          onOpenFx={() => biller.setActiveModal('fx')}
        />

        <CategoryFilters
          selectedCategory={biller.selectedCategory}
          visibleCount={biller.filteredSubscriptions.length}
          onSelectCategory={biller.setSelectedCategory}
        />

        <SubscriptionList
          subscriptions={biller.filteredSubscriptions}
          selectedCategory={biller.selectedCategory}
          converter={biller.converter}
          onDownloadICS={biller.downloadICSReminder}
          onEdit={biller.openEditModal}
          onDelete={biller.openDeleteModal}
        />
      </main>

      <FloatingAddButton onClick={biller.openAddModal} />

      <ToastBanner message={biller.toastMessage} />

      <SubscriptionModal
        isOpen={biller.activeModal === 'sub'}
        editingSub={biller.editingSub}
        converter={biller.converter}
        onClose={biller.closeModal}
        onSave={biller.saveSubscription}
      />

      <FxRatesModal
        isOpen={biller.activeModal === 'fx'}
        rates={biller.rates}
        onClose={biller.closeModal}
        onSave={biller.saveRates}
      />

      <SettingsModal
        isOpen={biller.activeModal === 'settings'}
        lastSyncedAt={biller.lastSyncedAt}
        settingsThemeStatus={biller.settingsThemeStatus}
        googleClientId={biller.googleClientId}
        hasEnvClientId={biller.hasEnvClientId}
        googleUser={biller.googleUser}
        isDriveSyncing={biller.isDriveSyncing}
        driveError={biller.driveError}
        onClose={biller.closeModal}
        onSaveGoogleClientId={biller.saveGoogleClientId}
        onSignInGoogle={biller.signInGoogle}
        onSignOutGoogle={biller.signOutGoogle}
        onSyncToDrive={biller.syncToGoogleDrive}
        onRestoreFromDrive={biller.restoreFromGoogleDrive}
        onResetAutoTheme={biller.resetAutoTheme}
        onExportJSON={biller.exportJSON}
        onExportCSV={biller.exportCSV}
        onImportJSON={biller.importBackupFile}
        onResetSamples={biller.resetSamples}
        onClearAll={biller.clearAllSubscriptions}
      />

      <DeleteConfirmModal
        subscription={
          biller.activeModal === 'delete' ? biller.pendingDeleteSub : null
        }
        converter={biller.converter}
        onClose={biller.closeModal}
        onConfirm={biller.confirmDeleteSubscription}
      />
    </div>
  );
};

export default App;
