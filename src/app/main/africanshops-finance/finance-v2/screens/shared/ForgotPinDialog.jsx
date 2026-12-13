import { useState } from 'react';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import FuseSvgIcon from '@fuse/core/FuseSvgIcon';
import { useRequestPinReset, useConfirmPinReset } from '../../hooks/useFintechApi';
import { F } from '../../financeUiTokens';
import TransactionPinField from './TransactionPinField';

/**
 * Retail-4 (2026-07-12): every account always HAS a PIN (required at
 * creation) — this exists for when the owner genuinely doesn't remember what
 * they set, not a "no PIN configured" state. Email-OTP stands in for the old
 * PIN that changeAccountPin would otherwise require.
 */
export default function ForgotPinDialog({ open, onClose, tokens, onReset }) {
  const { mutate: requestReset, isLoading: requesting } = useRequestPinReset();
  const { mutate: confirmReset, isLoading: confirming } = useConfirmPinReset();

  const [step, setStep] = useState('request'); // request -> verify -> success
  const [devOtp, setDevOtp] = useState(null);
  const [otp, setOtp] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmNewPin, setConfirmNewPin] = useState('');
  const [error, setError] = useState('');

  function reset() {
    setStep('request');
    setDevOtp(null);
    setOtp('');
    setNewPin('');
    setConfirmNewPin('');
    setError('');
  }

  function handleClose() {
    reset();
    onClose();
  }

  async function handleRequest() {
    setError('');
    try {
      const res = await requestReset();
      setDevOtp(res?._devOtp ?? null);
      setStep('verify');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleConfirm() {
    setError('');
    try {
      await confirmReset({ otp, newPin, confirmNewPin });
      setStep('success');
    } catch (err) {
      setError(err.message);
    }
  }

  const pinsMatch = newPin.length === 6 && newPin === confirmNewPin;

  return (
    <Dialog open={open} onClose={requesting || confirming ? undefined : handleClose} maxWidth="xs" fullWidth
      PaperProps={{ sx: { borderRadius: '20px', background: tokens.cardBg } }}>
      <DialogContent sx={{ p: 3 }}>
        <div className="flex items-center justify-between mb-16">
          <Typography style={{ fontSize: F.body, fontWeight: 700, color: tokens.textPrimary }}>Reset Transaction PIN</Typography>
          <IconButton size="small" onClick={handleClose} disabled={requesting || confirming}>
            <FuseSvgIcon size={18} style={{ color: tokens.textMuted }}>heroicons-outline:x</FuseSvgIcon>
          </IconButton>
        </div>

        {step === 'request' && (
          <div>
            <Typography style={{ fontSize: F.small, color: tokens.textMuted, marginBottom: 20 }}>
              We'll email a verification code to your registered address. Enter it to set a new PIN — no need to remember the old one.
            </Typography>
            {error && <Alert severity="error" sx={{ borderRadius: '10px', fontSize: F.small, mb: 2 }}>{error}</Alert>}
            <Button
              variant="contained" fullWidth disabled={requesting} onClick={handleRequest}
              sx={{ background: tokens.accentGradient, borderRadius: '12px', fontWeight: 700, py: 1.5, textTransform: 'none', fontSize: F.body }}
            >
              {requesting ? <CircularProgress size={20} sx={{ color: 'white' }} /> : 'Send Verification Code'}
            </Button>
          </div>
        )}

        {step === 'verify' && (
          <div>
            {/* reg-175 (founder, 9 Dec): the emailed code and both PINs are single digit boxes, same as every other PIN field */}
            <TransactionPinField value={otp} onChange={setOtp} tokens={tokens} label="Verification code" masked={false} />
            {devOtp && <Typography style={{ fontSize: F.small, color: tokens.warning, textAlign: 'center', marginBottom: 12 }}>DEV OTP: {devOtp}</Typography>}

            <TransactionPinField value={newPin} onChange={setNewPin} tokens={tokens} label="New 6-digit PIN" />
            <TransactionPinField value={confirmNewPin} onChange={setConfirmNewPin} tokens={tokens} label="Confirm new PIN" />
            {confirmNewPin.length === 6 && !pinsMatch && (
              <Typography style={{ fontSize: F.small, color: tokens.danger, textAlign: 'center', marginBottom: 8 }}>PINs do not match</Typography>
            )}

            {error && <Alert severity="error" sx={{ borderRadius: '10px', fontSize: F.small, mt: 2 }}>{error}</Alert>}

            <Button
              variant="contained" fullWidth disabled={otp.length < 6 || !pinsMatch || confirming} onClick={handleConfirm}
              sx={{ mt: 2, background: tokens.accentGradient, borderRadius: '12px', fontWeight: 700, py: 1.5, textTransform: 'none', fontSize: F.body, '&:disabled': { background: tokens.borderColor, color: tokens.textMuted } }}
            >
              {confirming ? <CircularProgress size={20} sx={{ color: 'white' }} /> : 'Set New PIN'}
            </Button>
            <Button onClick={reset} sx={{ mt: 1, color: tokens.textMuted, textTransform: 'none', width: '100%', fontSize: F.small }}>Start over</Button>
          </div>
        )}

        {step === 'success' && (
          <div className="text-center">
            <div className="w-56 h-56 rounded-full flex items-center justify-center mx-auto mb-16" style={{ background: tokens.successBg }}>
              <FuseSvgIcon size={28} style={{ color: tokens.success }}>heroicons-solid:check</FuseSvgIcon>
            </div>
            <Typography style={{ fontSize: F.body, fontWeight: 700, color: tokens.textPrimary, marginBottom: 8 }}>PIN reset</Typography>
            <Typography style={{ fontSize: F.small, color: tokens.textMuted, marginBottom: 20 }}>
              Use your new PIN for transactions from now on.
            </Typography>
            <Button
              variant="contained" fullWidth
              onClick={() => { reset(); onReset?.(); onClose(); }}
              sx={{ background: tokens.accentGradient, borderRadius: '12px', fontWeight: 700, py: 1.5, textTransform: 'none', fontSize: F.body }}
            >
              Done
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
