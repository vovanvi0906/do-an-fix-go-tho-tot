import { componentSize, radius, spacing, typography } from '../../../theme/tokens';

export const createHeaderStyles = colors => ({
  fullScreen:{flex:1,backgroundColor:colors.surface},
  headerGradient:{paddingHorizontal:spacing.lg,paddingTop:spacing.sm,paddingBottom:spacing.lg,borderBottomWidth:1,borderBottomColor:colors.primaryLight},
  headerRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  backBtn:{width:componentSize.touch,height:componentSize.touch,borderRadius:radius.card,backgroundColor:colors.surface,justifyContent:'center',alignItems:'center',minHeight:componentSize.touch,minWidth:componentSize.touch},
  headerTitle:{fontSize:typography.section.fontSize,fontFamily:'Inter_700Bold',fontWeight:'700',color:colors.textDark},
});
