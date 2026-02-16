// hooks/useAccentColor.ts
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useEffect, useState } from "react";
import { getShopState, ThemeId } from "../storage/shopStorage";
import { getAccent } from "../utils/theme";

export function useAccentColor() {
  const [themeId, setThemeId] = useState<ThemeId>("GREEN");
  const [accent, setAccent] = useState<string>(getAccent("GREEN"));

  const reload = useCallback(async () => {
    try {
      const s = await getShopState();
      const t = (s?.equippedTheme ?? "GREEN") as ThemeId;
      setThemeId(t);
      setAccent(getAccent(t));
    } catch {
      setThemeId("GREEN");
      setAccent(getAccent("GREEN"));
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  return { accent, themeId, reload };
}
