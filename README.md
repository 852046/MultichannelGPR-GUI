# MultichannelGPR-GUI

A graphical interface for [**MultichannelGPR**](https://github.com/tinawunderlich/MultichannelGPR), the MATLAB program by Tina Wunderlich for processing ground-penetrating radar data.

**This repository contains only the interface.** All calculations are done by the original program, which you need to download separately. This is an independent project and is not affiliated with or endorsed by the author of MultichannelGPR.

![Processing page: the processing chain as a drill core, with the radargram and its spectrum](docs/processing.png)

## Install

1. Download [MultichannelGPR](https://github.com/tinawunderlich/MultichannelGPR) (Code, Download ZIP) and unpack it.
2. Download this repository the same way and unpack it next to it:

   ```
   my-gpr-folder/
     MultichannelGPR-main/
     MultichannelGPR-GUI-main/
   ```

3. Start it:
   - **Windows:** double-click `START.bat`.
   - **macOS and Linux:** open MATLAB, go to the `MultichannelGPR-GUI-main` folder and type `GPRArayuz`. This also works on Windows.

If the program is somewhere else, the interface asks for its folder once and remembers it.

Requires MATLAB R2023a or newer. Developed on R2025b under Windows, without the Statistics toolbox. The code has paths for macOS and Linux, but they have not been tested. Text will look slightly different there because the Bahnschrift font comes with Windows. Reports are welcome.

No data at hand? Choose **Try the synthetic example** on the start page.

## What it does

| Page | |
|---|---|
| **Data** | Line plan, profile list, empty traces and spikes. Edit line coordinates or paste them from Excel. |
| **Processing** | Build the chain by adding, dragging and switching off layers. Drag time zero, the time cut, band-pass limits and gain points directly in the plots, and compare before and after. |
| **Slices** | Time or depth slices as named windows or as a film. Click the map to open the nearest profile and mark anomalies. |
| **3D** | Volume, section planes and profile fence, with gap filling, envelope, coherence, 3D migration and semblance smoothing. |
| **Velocity** | Fit diffraction hyperbolas by hand or automatically, and use the picks for migration. |
| **Tools** | Runs the program's own scripts (instrument converters, multichannel systems, CMP, SEG-Y and more) with their settings in a form. The original files are not changed. |
| **Export** | Figures, georeferenced slices, Excel tables, SEG-Y, GeoJSON, and `.mat` files with `settings.txt` that the original scripts can open. |

![Slices page](docs/slices.png)
![3D page](docs/3d.png)

The pictures show the built-in synthetic example.

## What has been tested

- **Data formats.** MALA single-antenna files with local coordinates (`.rd3`, `.rad`, `.corc`), GSSI `.DZT` and MultichannelGPR `.mat` files were tested. The other instruments use the original converters, which I could not test without sample data.
- **Results.** On one 13-profile MALA data set, the processing chain, the grid and the time slices matched `Processing.m`, `Radargrams2bins.m` and `make_Timeslices.m` to rounding error (relative difference below 1e-14).
- **Scripts on the Tools page.** Only `DZT_Convert.m` and `radargrams2sgy.m` were run from start to end.

The interface intentionally differs from the scripts in these cases:

- *Change number of samples*: `Processing.m` keeps the changed sample interval for the following profiles. The interface starts each profile with the correct one.
- *Time zero: amplitude threshold*: `Processing.m` does not read the threshold from `settings.txt`. The interface uses it.
- *RMS slices*: `make_Timeslices.m` stops with an error unless `followTopo` is on. The interface calculates them.
- *Spectrum checkpoint*: the interface exports the spectrum and leaves the data unchanged.

The processing steps suggested when you open data are only a starting point. Depths assume 0.1 m/ns until you set a velocity.

## Language

English is the default. Turkish is available in the menu at the lower left. To add a language, copy `diller/tr.json`, name it after the language code (for example `de.json`) and translate the second text of each pair. It then appears in the menu.

The code comments and most names in the code are Turkish.

## Citing

If you use results from this interface, please cite MultichannelGPR:

> Wunderlich, T. (2024). MultichannelGPR: A MATLAB tool for Ground Penetrating Radar data processing. *Journal of Open Source Software*, 9(102), 6767. https://doi.org/10.21105/joss.06767

## Licence

GPL-3.0-or-later, see [LICENSE](LICENSE). MultichannelGPR is by Tina Wunderlich and is licensed under GPL-3.0.

Please report problems with the interface here, not in the MultichannelGPR repository.

---

**Türkçe:** Bu depo, MultichannelGPR için yalnızca arayüzü içerir. Önce [özgün programı](https://github.com/tinawunderlich/MultichannelGPR) indirip bu klasörün yanına koy, sonra `START.bat` dosyasını aç. Dili sol alttaki menüden Türkçe yapabilirsin.
