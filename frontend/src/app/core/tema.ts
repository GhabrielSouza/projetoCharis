import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

/**
 * Identidade visual do Projeto Social Graça em Movimento.
 * Verde oliva da mão/folhas da logo (#3A5216) e dourado da cruz (#D49A2F).
 */

/** Verde da marca: o 700 é a cor exata da logo. */
export const VERDE_GRACA = {
    50: '#f4f7ec',
    100: '#e5edd3',
    200: '#cddca9',
    300: '#adc476',
    400: '#8ba64c',
    500: '#6b8934',
    600: '#526e27',
    700: '#3a5216',
    800: '#304412',
    900: '#27380f',
    950: '#151f07'
};

/** Superfícies em tom creme, como o fundo da logo. */
export const CREME_GRACA = {
    0: '#ffffff',
    50: '#fdf9f4',
    100: '#f7f1ea',
    200: '#ece4da',
    300: '#dcd2c6',
    400: '#b9ada0',
    500: '#91867a',
    600: '#6f655b',
    700: '#554d45',
    800: '#3b3530',
    900: '#26221f',
    950: '#161311'
};

/**
 * Extensão do preset com o verde da marca. O configurador do layout aplica esta mesma
 * extensão quando a cor primária "graca" está selecionada; a superfície creme vai à parte.
 */
export const TEMA_GRACA = {
    semantic: {
        primary: VERDE_GRACA,
        colorScheme: {
            light: {
                primary: {
                    color: '{primary.700}',
                    contrastColor: '#ffffff',
                    hoverColor: '{primary.800}',
                    activeColor: '{primary.900}'
                },
                highlight: {
                    background: '{primary.50}',
                    focusBackground: '{primary.100}',
                    color: '{primary.700}',
                    focusColor: '{primary.800}'
                }
            },
            dark: {
                primary: {
                    color: '{primary.400}',
                    contrastColor: '{surface.900}',
                    hoverColor: '{primary.300}',
                    activeColor: '{primary.200}'
                },
                highlight: {
                    background: 'color-mix(in srgb, {primary.400}, transparent 84%)',
                    focusBackground: 'color-mix(in srgb, {primary.400}, transparent 76%)',
                    color: 'rgba(255,255,255,.87)',
                    focusColor: 'rgba(255,255,255,.87)'
                }
            }
        }
    }
};

export const GracaPreset = definePreset(Aura, TEMA_GRACA, {
    semantic: {
        colorScheme: {
            light: { surface: CREME_GRACA },
            dark: { surface: CREME_GRACA }
        }
    }
});
