import { componentSize, radius, spacing, typography } from '../../../theme/tokens';

export const createPhotosStyles = colors => ({
  // Photos
photoScroll:{flexDirection:'row'},
  photoThumb:{width:68,height:68,borderRadius:radius.control,marginRight:spacing.sm,position:'relative',overflow:'hidden'},
  photoImage:{width:'100%',height:'100%'},
  photoRemoveBtn:{position:'absolute',top:4,right:4,width:componentSize.touch,height:componentSize.touch,borderRadius:radius.control,backgroundColor:colors.scrim,justifyContent:'center',alignItems:'center',minHeight:componentSize.touch,minWidth:componentSize.touch},
  photoAddBtn:{width:68,height:68,borderRadius:radius.control,borderWidth:componentSize.border,borderColor:colors.border,borderStyle:'dashed',backgroundColor:colors.primaryLight,justifyContent:'center',alignItems:'center',gap:spacing.xs},
  photoAddText:{fontSize:typography.caption.fontSize,fontFamily:'Inter_600SemiBold',color:colors.primary},
});
