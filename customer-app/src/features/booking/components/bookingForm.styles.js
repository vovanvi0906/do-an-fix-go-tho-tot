import { StyleSheet } from 'react-native';
import { createHeaderStyles } from './bookingHeader.styles';
import { createFieldsStyles } from './bookingFields.styles';
import { createContactStyles } from './bookingContact.styles';
import { createNotesStyles } from './bookingNotes.styles';
import { createScheduleStyles } from './bookingSchedule.styles';
import { createPhotosStyles } from './bookingPhotos.styles';
import { createActionsStyles } from './bookingActions.styles';
import { createSheetStyles } from './bookingSheet.styles';

export const createBookingStyles = colors => StyleSheet.create({
  ...createHeaderStyles(colors),
  ...createFieldsStyles(colors),
  ...createContactStyles(colors),
  ...createNotesStyles(colors),
  ...createScheduleStyles(colors),
  ...createPhotosStyles(colors),
  ...createActionsStyles(colors),
  ...createSheetStyles(colors),
});
