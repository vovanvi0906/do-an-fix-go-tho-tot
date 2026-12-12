import { Platform } from 'react-native';
import { componentSize, radius, spacing, typography } from '../../../theme/tokens';

export const createSheetStyles = colors => ({
  // Action Sheet
actionSheetOverlay:{flex:1,backgroundColor:colors.overlay,justifyContent:'flex-end'},
  actionSheet:{backgroundColor:colors.surface,borderTopLeftRadius:radius.card,borderTopRightRadius:radius.card,padding:spacing.section,paddingBottom:Platform.OS==='ios'?40:24},
  actionSheetTitle:{fontSize:typography.label.fontSize,fontFamily:'Inter_700Bold',fontWeight:'700',color:colors.textDark,marginBottom:spacing.lg,textAlign:'center'},
  actionSheetBtn:{flexDirection:'row',alignItems:'center',paddingVertical:spacing.md,gap:spacing.md,borderBottomWidth:1,borderBottomColor:colors.divider,minHeight:componentSize.touch},
  actionSheetBtnText:{fontSize:typography.label.fontSize,color:colors.textDark,fontFamily:'Inter_500Medium'},
});
