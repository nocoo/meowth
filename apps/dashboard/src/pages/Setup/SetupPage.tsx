import { Button, Input, ThemeToggle } from '@nocoo/basalt';
import { HexlyLink } from '@nocoo/basalt/components/app-header';
import { Field } from '@nocoo/basalt/components/field';
import { LoginBadge, LoginProviderButton, LoginScreen } from '@nocoo/basalt/components/login-badge';
import { useId, useState } from 'react';
import BrandMark from '@/components/BrandMark';
import { Notice } from '@/components/Notice';
import useSetupViewModel from '@/viewmodels/useSetupViewModel';

export default function SetupPage() {
  const vm = useSetupViewModel();
  const tokenId = useId();
  const codeId = useId();
  const [tokenInput, setTokenInput] = useState('');
  const [codeInput, setCodeInput] = useState('');

  const submitting = vm.status.kind === 'submitting';
  const errorMessage = vm.status.kind === 'error' ? vm.status.message : null;

  function handleTokenSubmit(e: React.FormEvent<HTMLFormElement>): void {
    e.preventDefault();
    void vm.submitToken(tokenInput);
  }
  function handleMintSubmit(e: React.FormEvent<HTMLFormElement>): void {
    e.preventDefault();
    void vm.submitMint(codeInput);
  }

  return (
    <LoginScreen
      actions={
        <>
          <HexlyLink project="meowth" name="Meowth" />
          <ThemeToggle />
        </>
      }
    >
      <LoginBadge
        brandName="Meowth"
        brandLogo={<BrandMark size={16} />}
        roleLabel="Setup"
        mark={null}
        title="Daemon setup"
        subtitle="Sign in to manage agents"
        error={errorMessage}
        status="Local daemon sign-in"
        statusTone="success"
      >
        {vm.mode === 'token' ? (
          <form onSubmit={handleTokenSubmit} className="w-full space-y-3" noValidate>
            <Field htmlFor={tokenId} label="Paste your root token to continue:">
              <Input
                id={tokenId}
                type="password"
                autoComplete="off"
                spellCheck={false}
                placeholder="mwt_..."
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                className="font-mono"
              />
            </Field>
            <LoginProviderButton type="submit" loading={submitting}>
              {submitting ? 'Continuing...' : 'Continue'}
            </LoginProviderButton>
            <div className="pt-1 text-center">
              <p className="text-basalt-muted-foreground text-xs">Don't have a token yet?</p>
              <Button
                type="button"
                variant="link"
                className="h-auto text-xs"
                onClick={() => vm.setMode('mint')}
              >
                I have a setup-code instead
              </Button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleMintSubmit} className="w-full space-y-3" noValidate>
            <Field
              htmlFor={codeId}
              label={
                <>
                  Paste the setup-code from <code>meowthd init --skip-token</code>:
                </>
              }
            >
              <Input
                id={codeId}
                type="password"
                autoComplete="off"
                spellCheck={false}
                placeholder="mws_..."
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                className="font-mono"
              />
            </Field>
            <LoginProviderButton type="submit" loading={submitting} disabled={vm.mintDisabled}>
              {submitting ? 'Minting...' : 'Mint token'}
            </LoginProviderButton>
            {vm.mintDisabled && vm.mintDisabledReason ? (
              <Notice variant="info">{vm.mintDisabledReason}</Notice>
            ) : null}
            <div className="pt-1 text-center">
              <Button
                type="button"
                variant="link"
                className="h-auto text-xs"
                onClick={() => vm.setMode('token')}
              >
                Back to "I already have a token"
              </Button>
            </div>
          </form>
        )}
      </LoginBadge>
    </LoginScreen>
  );
}
