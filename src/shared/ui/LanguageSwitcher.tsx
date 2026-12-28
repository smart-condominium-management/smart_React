import CheckIcon from '@mui/icons-material/Check';
import LanguageOutlinedIcon from '@mui/icons-material/LanguageOutlined';
import { Button, ListItemText, Menu, MenuItem } from '@mui/material';
import { useState } from 'react';
import { useLanguage } from '../../i18n';
import type { Language } from '../enums';

const LANGUAGE_SHORT_KEYS: Record<Language, string> = {
  AM: 'header.languageShort.AM',
  OM: 'header.languageShort.OM',
  EN: 'header.languageShort.EN',
};

const LANGUAGE_NAME_KEYS: Record<Language, string> = {
  AM: 'header.languageNames.AM',
  OM: 'header.languageNames.OM',
  EN: 'header.languageNames.EN',
};

export function LanguageSwitcher() {
  const { language, languages, setLanguage, t } = useLanguage();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  return (
    <>
      <Button
        color="inherit"
        size="small"
        aria-label={t('header.languageMenuLabel')}
        aria-haspopup="true"
        aria-expanded={Boolean(anchorEl)}
        data-testid="language-switcher-button"
        startIcon={<LanguageOutlinedIcon fontSize="small" />}
        onClick={(e) => setAnchorEl(e.currentTarget)}
        sx={{
          bgcolor: 'background.paper',
          border: 1,
          borderColor: 'divider',
          borderRadius: 99,
          px: 1.25,
          minHeight: 38,
          minWidth: 0,
          fontWeight: 600,
          whiteSpace: 'nowrap',
        }}
      >
        {t(LANGUAGE_SHORT_KEYS[language])}
      </Button>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {languages.map((langOption) => (
          <MenuItem
            key={langOption}
            selected={language === langOption}
            data-testid={`language-option-${langOption}`}
            onClick={() => {
              setLanguage(langOption);
              setAnchorEl(null);
            }}
          >
            <ListItemText>{t(LANGUAGE_NAME_KEYS[langOption])}</ListItemText>
            {language === langOption ? <CheckIcon fontSize="small" sx={{ ml: 2 }} /> : null}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
