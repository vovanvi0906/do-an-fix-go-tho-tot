import { componentSize, radius, spacing, typography } from '../../../theme/tokens';

export const createNotesStyles = colors => ({
  // Textarea Ghi chú
textareaCard:{height:84,paddingVertical:spacing.sm},
  textareaInput:{fontSize:typography.body.fontSize,fontFamily:'Inter_400Regular',color:colors.textDark,height:'100%'},
  hintContainer:{marginTop:spacing.sm},
  hintTitle:{fontSize:typography.caption.fontSize,fontFamily:'Inter_500Medium',color:colors.textMuted,fontStyle:'italic',marginBottom:spacing.none},
  hintLine:{fontSize:typography.caption.fontSize,fontFamily:'Inter_400Regular',color:colors.textMuted,fontStyle:'italic',lineHeight:typography.caption.lineHeight},
  // Toggle card thợ cũ
toggleWorkerCard:{flexDirection:'row',alignItems:'center',backgroundColor:colors.surfaceMuted,borderWidth:componentSize.border,borderColor:colors.border,borderRadius:radius.card,padding:spacing.md,marginBottom:spacing.xl,gap:spacing.md},
  userIconCircle:{width:40,height:40,borderRadius:radius.card,backgroundColor:colors.primaryLight,borderWidth:componentSize.border,borderColor:colors.border,justifyContent:'center',alignItems:'center'},
  toggleWorkerInfo:{flex:1},
  toggleWorkerTitle:{fontSize:typography.body.fontSize,fontFamily:'Inter_700Bold',fontWeight:'700',color:colors.textDark,marginBottom:spacing.none},
  toggleWorkerSub:{fontSize:typography.caption.fontSize,fontFamily:'Inter_400Regular',color:colors.textSub},
});
