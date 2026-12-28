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
import { t } from '../../i18n';
import {
  ApiError,
  getErrorMessageKey,
  getServerWaking,
  subscribeServerWaking,
} from '../../shared/api';
import { isValidEthiopianPhone, normalizeEthiopianPhone } from './phone';
import { useAuth } from './useAuth';
import { LanguageSwitcher } from '../../shared/ui';

export function LoginPage() {
  const { login } = useAuth();

  const [phoneInput, setPhoneInput] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [wakingServer, setWakingServer] = useState(() => getServerWaking());
  const [formErrorKey, setFormErrorKey] = useState<string | null>(null);
  const [phoneErrorKey, setPhoneErrorKey] = useState<string | null>(null);
  const [phoneHighlighted, setPhoneHighlighted] = useState(false);
  const [passwordErrorKey, setPasswordErrorKey] = useState<string | null>(null);
  const [passwordHighlighted, setPasswordHighlighted] = useState(false);

  useEffect(() => {
    return subscribeServerWaking(setWakingServer);
  }, []);

  const clearErrors = () => {
    setFormErrorKey(null);
    setPhoneErrorKey(null);
    setPhoneHighlighted(false);
    setPasswordErrorKey(null);
    setPasswordHighlighted(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) {
      return;
    }

    clearErrors();

    const normalizedPhone = normalizeEthiopianPhone(phoneInput);
    let hasValidationError = false;

    if (!isValidEthiopianPhone(normalizedPhone)) {
      setPhoneErrorKey('auth.phoneInvalid');
      setPhoneHighlighted(true);
      hasValidationError = true;
    }

    if (!password) {
      setPasswordErrorKey('auth.passwordRequired');
      setPasswordHighlighted(true);
      hasValidationError = true;
    }

    if (hasValidationError) {
      return;
    }

    setPhoneInput(normalizedPhone);
    setSubmitting(true);

    try {
      await login(normalizedPhone, password);
    } catch (err) {
      if (err instanceof ApiError) {
        setFormErrorKey(getErrorMessageKey(err.code));
        for (const detail of err.details) {
          if (detail.field === 'phoneNumber') {
            setPhoneHighlighted(true);
          } else if (detail.field === 'password') {
            setPasswordHighlighted(true);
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
      <Paper
        variant="outlined"
        sx={{
          width: '100%',
          maxWidth: 400,
          p: 4,
          borderRadius: 3,
        }}
      >
        <Stack spacing={2.5} component="form" onSubmit={(e) => void handleSubmit(e)} noValidate>
          <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="space-between">
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Box
                sx={{
                  width: 38,
                  height: 38,
                  borderRadius: 1.5,
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '1.05rem',
                }}
              >
                {t('app.brandInitial')}
              </Box>
              <Typography variant="h6" fontWeight={700}>
                {t('app.brand')}
              </Typography>
            </Stack>
            <LanguageSwitcher />
          </Stack>

          <Box>
            <Typography variant="subtitle1" fontWeight={600}>
              {t('auth.loginTitle')}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {t('auth.loginSubtitle')}
            </Typography>
          </Box>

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
            name="phoneNumber"
            label={t('auth.phoneLabel')}
            placeholder={t('auth.phonePlaceholder')}
            value={phoneInput}
            onChange={(e) => {
              setPhoneInput(e.target.value);
              if (phoneErrorKey || phoneHighlighted) {
                setPhoneErrorKey(null);
                setPhoneHighlighted(false);
              }
            }}
            error={phoneHighlighted || Boolean(phoneErrorKey)}
            helperText={phoneErrorKey ? t(phoneErrorKey) : undefined}
            autoComplete="tel"
            disabled={submitting}
            fullWidth
            size="medium"
          />

          <TextField
            name="password"
            label={t('auth.passwordLabel')}
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (passwordErrorKey || passwordHighlighted) {
                setPasswordErrorKey(null);
                setPasswordHighlighted(false);
              }
            }}
            error={passwordHighlighted || Boolean(passwordErrorKey)}
            helperText={passwordErrorKey ? t(passwordErrorKey) : undefined}
            autoComplete="current-password"
            disabled={submitting}
            fullWidth
            size="medium"
            InputProps={{
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                    onClick={() => setShowPassword((prev) => !prev)}
                    edge="end"
                    disabled={submitting}
                  >
                    {showPassword ? (
                      <VisibilityOffOutlinedIcon fontSize="small" />
                    ) : (
                      <VisibilityOutlinedIcon fontSize="small" />
                    )}
                  </IconButton>
                </InputAdornment>
              ),
            }}
          />

          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={submitting}
            fullWidth
            startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : undefined}
          >
            {submitting
              ? wakingServer
                ? t('common.wakingServer')
                : t('auth.signingIn')
              : t('auth.signInButton')}
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
}
