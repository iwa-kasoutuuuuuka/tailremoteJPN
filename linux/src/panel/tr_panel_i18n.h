#ifndef TR_PANEL_I18N_H
#define TR_PANEL_I18N_H

#include <stdbool.h>
#include <stdlib.h>
#include <string.h>

static inline bool tr_panel_is_ja(void) {
    static int cached = -1;
    if (cached >= 0) return cached != 0;
    const char *vars[] = { "TAILREMOTE_LANG", "LC_ALL", "LC_MESSAGES", "LANG" };
    for (size_t i = 0; i < sizeof(vars) / sizeof(vars[0]); ++i) {
        const char *v = getenv(vars[i]);
        if (v && v[0]) {
            cached = (v[0] == 'j' && v[1] == 'a' &&
                      (v[2] == '\0' || v[2] == '_' || v[2] == '-' || v[2] == '.')) ? 1 : 0;
            return cached != 0;
        }
    }
    cached = 0;
    return false;
}

#define TR_T(en, ja) (tr_panel_is_ja() ? (ja) : (en))

#endif
