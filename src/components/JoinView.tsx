import { AlertCircle } from 'lucide-react';
import { JoinHero } from './join/JoinHero';
import { LoggedInPanel } from './join/LoggedInPanel';
import { LoginPanel } from './join/LoginPanel';
import { SavedSessionBanner } from './join/SavedSessionBanner';
import { useJoinFlow } from './join/useJoinFlow';
import type { JoinViewProps } from './join/types';

export function JoinView(props: JoinViewProps) {
  const { connected, authConfig, initialCode } = props;
  const flow = useJoinFlow(props);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12 grid lg:grid-cols-12 gap-8 items-center">
      <JoinHero />

      {/* Cột phải: Đăng nhập -> Nhập mã phòng */}
      <div className="lg:col-span-6 space-y-4">
        {flow.savedSession && !flow.checkedRoom && (
          <SavedSessionBanner
            savedSession={flow.savedSession}
            connected={connected}
            joining={flow.joining}
            onResume={flow.handleResumeSaved}
            onDismiss={flow.handleDismissSaved}
          />
        )}

        <div className="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
          {flow.error && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-200 flex items-start gap-2.5 animate-pop">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{flow.error}</span>
            </div>
          )}

          {!flow.refreshAuth ? (
            <LoginPanel
              authConfig={authConfig}
              authTab={flow.authTab}
              onAuthTabChange={flow.setAuthTab}
              initialCode={initialCode ?? ''}
              connected={connected}
              name={flow.name}
              email={flow.email}
              phone={flow.phone}
              consent={flow.consent}
              loggingIn={flow.loggingIn}
              onNameChange={flow.setName}
              onEmailChange={flow.setEmail}
              onPhoneChange={flow.setPhone}
              onConsentChange={flow.setConsent}
              onQuickLogin={flow.handleQuickLogin}
              onGoogleLogin={flow.handleGoogleLogin}
              onClearError={() => flow.setError(null)}
            />
          ) : (
            <LoggedInPanel
              refreshAuth={flow.refreshAuth}
              onLogout={flow.handleLogoutAccount}
              checkedRoom={flow.checkedRoom}
              digits={flow.digits}
              boxRefs={flow.boxRefs}
              codeInput={flow.codeInput}
              connected={connected}
              checking={flow.checking}
              onCheckCode={(e) => flow.handleCheckCode(e)}
              onDigitChange={flow.handleDigitChange}
              onDigitKeyDown={flow.handleDigitKeyDown}
              onPaste={flow.handlePaste}
              onClearCode={flow.handleClearCode}
              displayName={flow.displayName}
              onDisplayNameChange={flow.setDisplayName}
              joining={flow.joining}
              onChangeCode={flow.handleChangeCode}
              onJoin={flow.handleJoinRoom}
            />
          )}
        </div>
      </div>
    </div>
  );
}
