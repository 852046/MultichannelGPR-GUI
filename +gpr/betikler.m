function L = betikler(kok)
% MultichannelGPR'daki bütün çalıştırılabilir betikler: ad, ne yaptığı, ayarları.
T = { ...
'cihaz','Mala_Import/MalaSingle_Convert.m','Convert MALA single antenna','Converts .rd3 files to radargrams.mat and SEG-Y; applies the GPS offset and UTM conversion.'
'cihaz','GSSI_Import/DZT_Convert.m','Convert GSSI files','Converts .DZT files from SIR-20, 30, 3000, 4000, Tablet and UtilityScan to .mat and SEG-Y.'
'cihaz','GSSI_Import/Set_Coordinates.m','Set coordinates for GSSI markers','Lists the markers set during recording, corrects them and assigns positions.'
'cihaz','GSSI_Import/Split_Markergroups.m','Split GSSI marker groups','Splits zigzag lines measured in one file by their marker groups.'
'cihaz','GSSI_Import/smoothDZG.m','Smooth GSSI GPS track','Fits GPS jumps to a RANSAC line and writes new .DZG files. Run before converting.'
'cihaz','GSSI_Import/Profile_plan_from_DZG.m','GSSI profile plan','Draws a profile map from .DZG files.'
'cihaz','SensorsSoftware_Import/Noggin_Convert.m','Convert Noggin / EKKO, with GPS','Converts .HD and .DT1 files with GPS positions to .mat.'
'cihaz','SensorsSoftware_Import/Noggin_Convert_withoutGPS.m','Convert Noggin / EKKO, without GPS','Positions parallel lines measured with a survey wheel by their line spacing; can recalibrate the wheel.'
'cihaz','SensorsSoftware_Import/Coordinate_Control.m','Correct profile ends','Writes the start and end coordinates of the profiles to a text file and reads your corrections back.'
'cihaz','Radarteam_Import/Radarteam_Convert.m','Convert Radarteam','Converts Radarteam SEG-Y files to .mat.'
'cihaz','Proceq_Import/Proceq_Convert.m','Convert Proceq','Converts Proceq low- and high-frequency SEG-Y files to .mat.'
'cok','Mala_Import/Mala3D.m','MIRA: raw data to grid','Reads an rSlicer folder, processes it and bins it directly into a 3D grid.'
'cok','Mala_Import/MalaProcessing.m','MIRA: read and process','Reads rSlicer records and processes them with the settings.txt chain; no binning.'
'cok','Mala_Import/MalaProcessing_withoutGPS.m','MIRA: read and process without GPS','Reads and processes records without GPS that have one file per channel.'
'cok','Mala_Import/Bin_MalaProc.m','MIRA: bin to grid','Bins processed MIRA profiles into 3D cells.'
'cok','Mala_Import/Sampleslices_MalaProc.m','MIRA: sample slices','Creates slices with each channel balanced separately; reduces striping.'
'cok','Export_Import/convert_PPS2pos.m','MIRA: convert PPS positions','Converts a GPS record with PPS time stamps to .pos files. Run before reading.'
'cok','Export_Import/Mala_raw2sgy.m','MIRA: raw data to SEG-Y','Writes raw rSlicer records as SEG-Y.'
'cok','SensorsSoftware_Import/Spidar_Processing.m','Spidar: read and process','Reads and processes Spidar multichannel records.'
'cok','SensorsSoftware_Import/Bin_SpidarProc.m','Spidar: bin to grid','Bins processed Spidar profiles into 3D cells.'
'cok','ImpulseRadar_Import/ImpulseRadar_Processing.m','ImpulseRadar: read and process','Reads .iprb records and processes them with the settings.txt chain.'
'cok','ImpulseRadar_Import/Bin_ImpulseRadarProc.m','ImpulseRadar: bin to grid','Bins processed profiles into 3D cells.'
'cok','ImpulseRadar_Import/Sampleslices_ImpulseRadarProc.m','ImpulseRadar: sample slices','Creates slices with each channel balanced separately.'
'cok','Scripts_for_2D/profiles2radargrams.m','Select profiles from a large data set','Collects chosen profiles and channels in one radargrams.mat.'
'iki','Scripts_for_2D/Process_SingleProfile.m','Test processing on one profile','Opens the program''s own processing test window; writes settings.txt.'
'iki','Scripts_for_2D/Processing.m','Process all profiles','Applies the settings.txt chain to all profiles and writes to the processed folder.'
'iki','Scripts_for_2D/Check_t0.m','Check time zero','Opens a window that compares the t0 correction methods.'
'iki','Scripts_for_2D/prepareMigrationFiles.m','Prepare migration files','Creates the velocity model (vgrid.mat) and topography (topo.mat) files.'
'iki','Scripts_for_2D/make_smooth_Topo.m','Smooth topography','Derives one smooth surface from the elevations of all profiles.'
'iki','Scripts_for_2D/make_constant_dz.m','Equalise depth step','Brings profiles migrated with different velocities to one depth axis.'
'iki','Scripts_for_2D/Join_Radargrams.m','Join two data sets','Turns two radargrams.mat folders into one data set.'
'iki','Scripts_for_2D/Sort_Radargrams.m','Sort profiles','Sorts parallel profiles from south to north and turns them all west to east.'
'grid','Scripts_for_3D/Radargrams2bins.m','Bin profiles to grid','Places processed profiles into 3D cells (3D_Grid_R folders).'
'grid','Scripts_for_3D/make_Timeslices.m','Make time or depth slices','Extracts slices from the 3D grid, interpolates and saves them.'
'grid','Scripts_for_3D/Processing_3Dblocks.m','Process 3D block','Applies envelope, coherence, 3D migration, semblance smoothing and gap filling.'
'grid','Scripts_for_3D/interpolate_Timeslices.m','Re-interpolate slices','Interpolates existing slices with another radius without recalculating them.'
'grid','Scripts_for_3D/Timeslices_kk_pieslicefilter.m','Filter stripes in slices','Removes survey-line stripes with a pie-slice filter in the kk domain; areas can be separated with a shapefile.'
'grid','Scripts_for_3D/make_Timeslices_from_SampleSlices.m','Slices from sample slices','Creates time or depth slices from PondView or sample slices.'
'grid','Scripts_for_3D/Bins2radargrams.m','Extract profiles from grid','Creates radargrams from the rows and columns of the 3D grid.'
'grid','Scripts_for_3D/make_Radargram.m','Section along any line of the grid','Extracts radargrams along lines from a list or lines you draw on the map.'
'grid','Scripts_for_3D/prepareRadargramList.m','Prepare section list','Writes a list of section starts and ends from shapefile lines.'
'grid','Scripts_for_3D/extract_3Dblock.m','Cut out a small block','Extracts a 3D block with a chosen corner and size from a large area.'
'grid','Scripts_for_3D/Joining_Areas.m','Join rectangles','Collects an area gridded in parts into one matrix.'
'grid','Scripts_for_3D/Joining_Bins.m','Join different grids','Collects data sets with equal or similar grids in one grid.'
'grid','Scripts_for_3D/Joining_Adjusting_Tsl.m','Join slices from different days','Matches the amplitudes of two surveys'' slices and joins them.'
'hiz','Velocity/Velocity_2D.m','Pick hyperbolas','Opens the program''s own velocity window; pick hyperbolas by hand or with semblance.'
'hiz','Velocity/Make_1Dv.m','Create 1D velocity function','Fits a time-dependent velocity curve to velocity picks (vrms.mat).'
'hiz','CMP_Processing/CMP_Processing.m','Analyse a CMP measurement','Finds velocity and layer thickness from a common-midpoint record.'
'goster','Visualization/Tsl_Radargrams.m','Linked slices and radargrams','Shows the slice map and the radargrams in linked windows.'
'goster','Visualization/Radargrams_Map.m','Linked map and radargrams','Shows the profile map linked to the radargrams; no slices needed.'
'goster','Visualization/plot_Timeslices.m','Slice viewer','Browses existing slices with a slider.'
'goster','Visualization/PondViewer.m','PondView','3D view with stacked transparent slices (Grasmueck and Viggiano, 2018).'
'goster','Visualization/View_3Dblock.m','3D block viewer','Shows the gridded block with three section planes.'
'goster','Visualization/Plot_Radargrams_Timeslices_3D.m','Plot radargrams and slices in 3D','Combines radargrams and slices in one 3D figure.'
'goster','Visualization/LayerPicking.m','Pick layers','Opens a window to trace layers in radargrams and saves the picks.'
'goster','Visualization/ReadPlotLayerPicks.m','Plot layer picks','Reads and plots saved layer picks.'
'yaz','Visualization/saveFigures.m','Save radargrams as figures','Writes PNG, EPS and georeferenced PNG; has wiggle plot and GeoJSON options.'
'yaz','Visualization/Save_Tsl_Figures.m','Save slices as georeferenced figures','Writes slices as PNG with a world file for use in a GIS.'
'yaz','Visualization/saveFigures_vgrid.m','Save velocity sections','Writes the velocity model in vgrid.mat as figures.'
'yaz','Visualization/saveProfileLocations.m','Profile locations to GeoJSON','Creates a line file for a GIS from MIRA .pos files.'
'yaz','Scripts_for_2D/radargrams2sgy.m','Radargrams to SEG-Y','Writes processed profiles as SEG-Y (e.g. for Kingdom).'
};
L = {};
for i = 1:size(T,1)
    f = fullfile(kok,strrep(T{i,2},'/',filesep));  if ~isfile(f), continue, end
    [B,s] = gpr.betikCoz(f);
    for j = 1:numel(B)
        B{j} = rmfield(B{j},{'bas','son'});
        if strcmp(B{j}.k,'platform'), B{j}.v = '3'; if ismac, B{j}.v = '2'; elseif isunix, B{j}.v = '1'; end, end
    end
    L{end+1} = struct('tur',T{i,1},'dosya',T{i,2},'ad',gpr.T(T{i,3}),'aciklama',gpr.T(T{i,4}),'par',{B},'klasorSorar',contains(s,'uigetdir'),'girdiIster',contains(s,'input(')); %#ok<AGROW>
end
end
