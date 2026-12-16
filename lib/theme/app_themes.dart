import 'package:flutter/material.dart';
import '../models/focus_models.dart';

class AppThemes {
  static ThemeData build(FocusThemeId id) {
    switch (id) {
      case FocusThemeId.midnight:
        return _buildTheme(
          brightness: Brightness.dark,
          seed: const Color(0xFF38BDF8),
          secondary: const Color(0xFF34D399),
          bg: const Color(0xFF070B14),
          surface: const Color(0xFF0D1424),
          card: const Color(0xFF111B2E),
          border: const Color(0xFF1E2D4A),
        );
      case FocusThemeId.forest:
        return _buildTheme(
          brightness: Brightness.dark,
          seed: const Color(0xFF34D399),
          secondary: const Color(0xFFFBBF24),
          bg: const Color(0xFF06110D),
          surface: const Color(0xFF0B1C16),
          card: const Color(0xFF10261E),
          border: const Color(0xFF1B3B2F),
        );
      case FocusThemeId.slate:
        return _buildTheme(
          brightness: Brightness.light,
          seed: const Color(0xFF2563EB),
          secondary: const Color(0xFF0EA5E9),
          bg: const Color(0xFFF6F8FC),
          surface: Colors.white,
          card: Colors.white,
          border: const Color(0xFFE2E8F0),
        );
    }
  }

  static ThemeData _buildTheme({
    required Brightness brightness,
    required Color seed,
    required Color secondary,
    required Color bg,
    required Color surface,
    required Color card,
    required Color border,
  }) {
    final scheme = ColorScheme.fromSeed(
      seedColor: seed,
      secondary: secondary,
      brightness: brightness,
      surface: surface,
    );
    return ThemeData(
      useMaterial3: true,
      brightness: brightness,
      colorScheme: scheme,
      scaffoldBackgroundColor: bg,
      appBarTheme: AppBarTheme(
        backgroundColor: bg,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        centerTitle: false,
      ),
      cardTheme: CardThemeData(
        elevation: 0,
        color: card,
        shape: RoundedRectangleBorder(
          borderRadius: const BorderRadius.all(Radius.circular(20)),
          side: BorderSide(color: border, width: 1),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          side: BorderSide(color: border),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: card,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: border),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: border),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: surface,
        elevation: 0,
        indicatorColor: seed.withValues(alpha: 0.16),
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
      ),
    );
  }
}
