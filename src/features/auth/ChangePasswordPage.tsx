import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { t } from '../../i18n';
import {
  ApiError,
  getErrorMessageKey,
  getServerWaking,
  subscribeServerWaking,
} from '../../shared/api';
import { LanguageSwitcher, useToast } from '../../shared/ui';
import { useAuth } from './useAuth';
import { getDefaultHomeRoute } from './authService';

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72;

export function ChangePasswordPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user, changePassword, logout } = useAuth();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [wakingServer, setWakingServer] = useState(() => getServerWaking());

  const [formErrorKey, setFormErrorKey] = useState<string | null>(null);
  const [currentErrorKey, setCurrentErrorKey] = useState<string | null>(null);
  const [currentHighlighted, setCurrentHighlighted] = useState(false);
  const [newErrorKey, setNewErrorKey] = useState<string | null>(null);
  const [newHighlighted, setNewHighlighted] = useState(false);
  const [confirmErrorKey, setConfirmErrorKey] = useState<string | null>(null);

  useEffect(() => {
    return subscribeServerWaking(setWakingServer);
  }, []);

  const isForced = Boolean(user?.mustChangePassword);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) {
      return;
    }

    setFormErrorKey(null);
    setCurrentErrorKey(null);
    setCurrentHighlighted(false);
    setNewErrorKey(null);
    setNewHighlighted(false);
    setConfirmErrorKey(null);

    let hasValidationError = false;

    if (!currentPassword) {
      setCurrentErrorKey('auth.currentPasswordRequired');
      setCurrentHighlighted(true);
      hasValidationError = true;
    }

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setNewErrorKey('auth.passwordMin');
      setNewHighlighted(true);
      hasValidationError = true;
    } else if (newPassword.length > MAX_PASSWORD_LENGTH) {
      setNewErrorKey('auth.passwordMax');
      setNewHighlighted(true);
      hasValidationError = true;
    }

    if (confirmPassword !== newPassword) {
      setConfirmErrorKey('auth.passwordsMismatch');
      hasValidationError = true;
    }

    if (hasValidationError) {
      return;
    }

    setSubmitting(true);
    try {
      const updatedUser = await changePassword(currentPassword, newPassword);
      showToast(t('auth.passwordUpdated'), 'success');
      navigate(getDefaultHomeRoute(updatedUser), { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setFormErrorKey(getErrorMessageKey(err.code));
        for (const detail of err.details) {
          if (detail.field === 'currentPassword') {
            setCurrentHighlighted(true);
          } else if (detail.field === 'newPassword') {
            setNewHighlighted(true);
          }
        }
      } else {
        setFormErrorKey('errors.UNKNOWN_ERROR');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 2,
        bgcolor: 'background.default',
      }}
    >
      <Paper variant="outlined" sx={{ width: '100%', maxWidth: 420, p: 4, borderRadius: 3 }}>
        <Stack spacing={2.5} component="form" onSubmit={(e) => void handleSubmit(e)} noValidate>
          <Stack
            direction="row"
            spacing={1.5}
            alignItems="flex-start"
            justifyContent="space-between"
          >
            <Box>
              <Typography variant="h6" fontWeight={700}>
                {t('auth.changePasswordTitle')}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {t('auth.changePasswordSubtitle')}
              </Typography>
            </Box>
            <LanguageSwitcher />
          </Stack>

          {isForced ? <Alert severity="info">{t('auth.changePasswordForcedNote')}</Alert> : null}

          {formErrorKey ? (
            <Alert severity="error" role="alert">
              {t(formErrorKey)}
            </Alert>
          ) : null}

          {submitting && wakingServer ? (
            <Alert
              severity="info"
              role="status"
              icon={<CircularProgress size={18} color="inherit" />}
            >
              {t('common.wakingServer')}
            </Alert>
          ) : null}

          <TextField
            name="currentPassword"
            label={t('auth.currentPasswordLabel')}
            type={showCurrent ? 'text' : 'password'}
            value={currentPassword}
            onChange={(e) => {
              setCurrentPassword(e.target.value);
              setCurrentErrorKey(null);
              setCurrentHighlighted(false);
            }}
            error={currentHighlighted || Boolean(currentErrorKey)}
            helperText={currentErrorKey ? t(currentErrorKey) : undefined}
            autoComplete="current-password"
            disabled={submitting}
            fullWidth
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    aria-label={showCurrent ? t('auth.hidePassword') : t('auth.showPassword')}
                    onClick={() => setShowCurrent((prev) => !prev)}
                    edge="end"
                    disabled={submitting}
                  >
                    {showCurrent ? (
                      <VisibilityOffOutlinedIcon fontSize="small" />
                    ) : (
                      <VisibilityOutlinedIcon fontSize="small" />
                    )}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />

          <TextField
            name="newPassword"
            label={t('auth.newPasswordLabel')}
            type={showNew ? 'text' : 'password'}
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value);
              setNewErrorKey(null);
              setNewHighlighted(false);
            }}
            error={newHighlighted || Boolean(newErrorKey)}
            helperText={newErrorKey ? t(newErrorKey) : t('auth.newPasswordRules')}
            autoComplete="new-password"
            disabled={submitting}
            fullWidth
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    aria-label={showNew ? t('auth.hidePassword') : t('auth.showPassword')}
                    onClick={() => setShowNew((prev) => !prev)}
                    edge="end"
                    disabled={submitting}
                  >
                    {showNew ? (
                      <VisibilityOffOutlinedIcon fontSize="small" />
                    ) : (
                      <VisibilityOutlinedIcon fontSize="small" />
                    )}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />

          <TextField
            name="confirmPassword"
            label={t('auth.confirmPasswordLabel')}
            type={showConfirm ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              setConfirmErrorKey(null);
            }}
            error={Boolean(confirmErrorKey)}
            helperText={confirmErrorKey ? t(confirmErrorKey) : undefined}
            autoComplete="new-password"
            disabled={submitting}
            fullWidth
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    aria-label={showConfirm ? t('auth.hidePassword') : t('auth.showPassword')}
                    onClick={() => setShowConfirm((prev) => !prev)}
                    edge="end"
                    disabled={submitting}
                  >
                    {showConfirm ? (
                      <VisibilityOffOutlinedIcon fontSize="small" />
                    ) : (
                      <VisibilityOutlinedIcon fontSize="small" />
                    )}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />

          <Stack direction="row" spacing={1.5}>
            {!isForced ? (
              <Button
                variant="outlined"
                onClick={() => navigate(getDefaultHomeRoute(user))}
                disabled={submitting}
                fullWidth
              >
                {t('common.backToDashboard')}
              </Button>
            ) : (
              <Button
                variant="outlined"
                color="error"
                onClick={() => void logout()}
                disabled={submitting}
                fullWidth
              >
                {t('header.signOut')}
              </Button>
            )}
            <Button
              type="submit"
              variant="contained"
              disabled={submitting}
              fullWidth
              startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : undefined}
            >
              {submitting
                ? wakingServer
                  ? t('common.wakingServer')
                  : t('auth.updatingPassword')
                : t('auth.updatePasswordButton')}
            </Button>
          </Stack>
        </Stack>
      </Paper>
    </Box>
  );
}
