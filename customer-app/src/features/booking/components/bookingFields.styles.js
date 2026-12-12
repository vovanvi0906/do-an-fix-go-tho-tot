import { componentSize, radius, spacing, typography } from '../../../theme/tokens';

export const createFieldsStyles = colors => ({
  formScrollView:{flex:1,backgroundColor:colors.surface},
  scrollContent:{paddingHorizontal:spacing.xl,paddingTop:spacing.lg},
  errorBox:{flexDirection:'row',alignItems:'center',backgroundColor:colors.dangerLight,borderWidth:componentSize.border,borderColor:colors.dangerBorder,borderRadius:radius.control,padding:spacing.md,marginBottom:spacing.lg,gap:spacing.sm},
  errorText:{flex:1,fontSize:typography.caption.fontSize,color:colors.danger,fontFamily:'Inter_500Medium'},
  fieldGroup:{marginBottom:spacing.lg},
  fieldLabel:{fontSize:typography.body.fontSize,fontFamily:'Inter_700Bold',fontWeight:'700',color:colors.textDark,marginBottom:spacing.sm},
  labelWithSubRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:spacing.sm},
  fieldSubLabel:{fontSize:typography.caption.fontSize,color:colors.textMuted},
  asterisk:{color:colors.danger},
  customNoticeCard:{flexDirection:'row',alignItems:'flex-start',backgroundColor:colors.primaryLight,borderWidth:componentSize.border,borderColor:colors.border,borderRadius:radius.card,padding:spacing.md,marginBottom:spacing.lg,gap:spacing.sm},
  customNoticeIcon:{width:32,height:32,borderRadius:radius.card,backgroundColor:colors.primaryLight,justifyContent:'center',alignItems:'center'},
  customNoticeTitle:{fontSize:typography.body.fontSize,fontFamily:'Inter_700Bold',fontWeight:'700',color:colors.primary,marginBottom:spacing.xs},
  customNoticeSub:{fontSize:typography.caption.fontSize,fontFamily:'Inter_400Regular',color:colors.primary,lineHeight:typography.caption.lineHeight},
  inputCard:{backgroundColor:colors.surface,borderWidth:componentSize.border,borderColor:colors.controlBorder,borderRadius:radius.control,paddingHorizontal:spacing.md,minHeight:componentSize.input,justifyContent:'center'},
  inputCardCustom:{borderColor:colors.primary,backgroundColor:colors.surfaceMuted},
  inputCardWithAction:{flexDirection:'row',alignItems:'center',backgroundColor:colors.surface,borderWidth:componentSize.border,borderColor:colors.controlBorder,borderRadius:radius.control,paddingHorizontal:spacing.md,minHeight:componentSize.input},
  textInput:{fontSize:typography.body.fontSize,fontFamily:'Inter_500Medium',color:colors.textDark},
  textInputFlex:{flex:1,fontSize:typography.body.fontSize,fontFamily:'Inter_500Medium',color:colors.textDark},
  inputRightAction:{padding:spacing.xs,minHeight:componentSize.touch,minWidth:componentSize.touch},
  checkboxRow:{flexDirection:'row',alignItems:'center',marginTop:spacing.sm,gap:spacing.sm},
  checkboxBox:{width:20,height:20,borderRadius:4,borderWidth:componentSize.border,borderColor:colors.controlBorder,backgroundColor:colors.surface,justifyContent:'center',alignItems:'center'},
  checkboxBoxChecked:{backgroundColor:colors.primaryDeep,// Xanh dương chủ đạo
borderColor:colors.primary},
  checkboxLabel:{fontSize:typography.caption.fontSize,fontFamily:'Inter_400Regular',color:colors.textBody,flex:1},
});
