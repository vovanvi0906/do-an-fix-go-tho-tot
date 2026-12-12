import { Platform } from 'react-native';
import { componentSize, radius, spacing, typography } from '../../../theme/tokens';

export const createActionsStyles = colors => ({
  // Bottom Fixed Bar
bottomBar:{position:'absolute',bottom:0,left:0,right:0,backgroundColor:colors.surface,borderTopWidth:1,borderTopColor:colors.divider,paddingHorizontal:spacing.xl,paddingTop:spacing.md,paddingBottom:Platform.OS==='ios'?34:16},
  submitOrderBtn:{backgroundColor:colors.primaryDeep,// XANH DƯƠNG CHỦ ĐẠO FIXGO
borderRadius:radius.card,minHeight:componentSize.input,justifyContent:'center',alignItems:'center'},
  submitBtnDisabled:{opacity:0.6},
  submitOrderBtnText:{fontSize:typography.label.fontSize,fontFamily:'Inter_700Bold',fontWeight:'700',color:colors.onBrand// Chữ trắng trên nền xanh dương
},
  // Timeout state
timeoutContainer:{flex:1,justifyContent:'center',alignItems:'center',paddingHorizontal:spacing.xxl},
  timeoutIcon:{width:80,height:80,borderRadius:40,backgroundColor:colors.primaryLight,justifyContent:'center',alignItems:'center',marginBottom:spacing.xl},
  timeoutTitle:{fontSize:typography.section.fontSize,fontFamily:'Inter_700Bold',fontWeight:'700',color:colors.textDark,marginBottom:spacing.sm},
  timeoutSub:{fontSize:typography.body.fontSize,color:colors.textSub,textAlign:'center',lineHeight:typography.caption.lineHeight,marginBottom:spacing.section},
  retryBtn:{backgroundColor:colors.primaryDeep,paddingVertical:spacing.md,paddingHorizontal:spacing.xxl,borderRadius:radius.card,marginBottom:spacing.md},
  retryBtnText:{fontSize:typography.label.fontSize,fontFamily:'Inter_700Bold',fontWeight:'700',color:colors.onBrand},
  backLinkBtn:{paddingVertical:spacing.sm,minHeight:componentSize.touch},
  backLinkText:{fontSize:typography.body.fontSize,color:colors.primary,fontFamily:'Inter_600SemiBold'},
});
