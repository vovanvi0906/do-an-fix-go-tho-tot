import { componentSize, radius, spacing, typography } from '../../../theme/tokens';

export const createContactStyles = colors => ({
  // Số điện thoại với cờ
phoneRow:{flexDirection:'row',gap:spacing.sm},
  flagContainer:{width:90,minHeight:componentSize.input,borderWidth:componentSize.border,borderColor:colors.controlBorder,borderRadius:radius.control,backgroundColor:colors.surface,justifyContent:'center',alignItems:'center'},
  flagBox:{flexDirection:'row',alignItems:'center',gap:spacing.xs},
  vnFlag:{width:22,height:15,backgroundColor:'#DA251D',borderRadius:2,justifyContent:'center',alignItems:'center'},
  flagCode:{fontSize:typography.body.fontSize,fontFamily:'Inter_600SemiBold',fontWeight:'600',color:colors.textDark},
  phoneInputContainer:{flex:1,minHeight:componentSize.input,borderWidth:componentSize.border,borderColor:colors.controlBorder,borderRadius:radius.control,backgroundColor:colors.surface,paddingHorizontal:spacing.md,justifyContent:'center'},
});
